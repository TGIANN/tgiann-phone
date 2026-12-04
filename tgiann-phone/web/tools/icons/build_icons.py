import json
import os
import sys

import numpy as np
import potrace
from PIL import Image
from scipy import ndimage as ndi

from design import dark_accent, tile_design
from glyph_alpha import fit_frame, load_alpha, place, split_cells
from sources import APP_ORDER, COLOR_SHEETS, DARK_DESIGN, FINISH, GLYPH_GRID, GLYPH_SHEET, SHEET_GRIDS, SHEETS, SRC_DIR

HERE = os.path.dirname(os.path.abspath(__file__))
UI_ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
OUT_DIR = os.path.join(HERE, "out")
FIXES_PATH = os.path.join(HERE, "fixes.json")

VIEW = 100
SCALE = 3
STD_WINDOW = 9
STD_LIMIT = 14
BORDER_ZONE = 0.035
TRACE_SIZE = 480


def load_rgb(name):
    return np.asarray(Image.open(os.path.join(SRC_DIR, SHEETS[name])).convert("RGB")).astype(np.float32)


def local_std(lum, size):
    mean = ndi.uniform_filter(lum, size)
    mean_sq = ndi.uniform_filter(lum * lum, size)
    return np.sqrt(np.maximum(mean_sq - mean * mean, 0))


def cluster_bands(starts, stops, count):
    order = np.argsort(starts)
    groups = []
    for i in order:
        if groups and starts[i] - groups[-1][-1][0] < 40:
            groups[-1].append((starts[i], stops[i]))
        else:
            groups.append([(starts[i], stops[i])])
    groups.sort(key=len, reverse=True)
    groups = sorted(groups[:count], key=lambda g: g[0][0])
    return [(int(np.median([g[0] for g in grp])), int(np.median([g[1] for g in grp]))) for grp in groups]


def detect_tiles(rgb, rows, cols):
    lum = rgb.mean(2)
    flat = local_std(lum, STD_WINDOW) < STD_LIMIT
    flat = ndi.binary_opening(flat, iterations=3)
    flat = ndi.binary_fill_holes(flat)
    lab, n = ndi.label(flat)
    sizes = ndi.sum(flat, lab, range(1, n + 1))
    big = sizes > np.median(np.sort(sizes)[::-1][: rows * cols]) * 0.5
    boxes = [b for b, keep in zip(ndi.find_objects(lab), big) if keep]
    pad = STD_WINDOW // 2
    row_bands = cluster_bands([b[0].start for b in boxes], [b[0].stop for b in boxes], rows)
    col_bands = cluster_bands([b[1].start for b in boxes], [b[1].stop for b in boxes], cols)
    if len(row_bands) != rows or len(col_bands) != cols:
        raise RuntimeError(f"grid detection failed: {len(row_bands)} rows, {len(col_bands)} cols")
    tiles = []
    for r0, r1 in row_bands:
        row = []
        for c0, c1 in col_bands:
            row.append((c0 - pad, r0 - pad, c1 + pad, r1 + pad))
        tiles.append(row)
    return tiles


def tile_frame(box):
    x0, y0, x1, y1 = box
    size = ((x1 - x0) + (y1 - y0)) / 2
    return (x0 + x1) / 2, (y0 + y1) / 2, size


def crop_scaled(rgb, box):
    cx, cy, size = tile_frame(box)
    half = size / 2
    x0, y0 = int(round(cx - half)), int(round(cy - half))
    n = int(round(size))
    img = Image.fromarray(rgb[y0 : y0 + n, x0 : x0 + n].astype(np.uint8))
    return img, (x0, y0, n)


def drop_border_components(mask, zone):
    lab, n = ndi.label(mask)
    if n == 0:
        return mask
    h, w = mask.shape
    border = np.zeros_like(mask)
    border[:zone, :] = True
    border[-zone:, :] = True
    border[:, :zone] = True
    border[:, -zone:] = True
    touching = np.unique(lab[border & mask])
    return mask & ~np.isin(lab, touching)


def clean_mask(mask, min_area):
    lab, n = ndi.label(mask)
    if n:
        sizes = ndi.sum(mask, lab, range(1, n + 1))
        mask = np.isin(lab, np.nonzero(sizes >= min_area)[0] + 1)
    holes = ndi.binary_fill_holes(mask) & ~mask
    lab, n = ndi.label(holes)
    if n:
        sizes = ndi.sum(holes, lab, range(1, n + 1))
        mask = mask | np.isin(lab, np.nonzero(sizes < min_area)[0] + 1)
    return mask


def glyph_mask(rgb, box, kind, fix):
    img, _ = crop_scaled(rgb, box)
    n = img.size[0] * SCALE
    arr = np.asarray(img.resize((n, n), Image.LANCZOS)).astype(np.float32)
    arr = ndi.gaussian_filter(arr, sigma=(0.55 * SCALE, 0.55 * SCALE, 0))
    lum = arr.mean(2)
    if kind == "light":
        mask = lum > fix.get("threshold", 190)
    else:
        mask = arr.max(2) > fix.get("threshold", 95)
    mask = drop_border_components(mask, int(n * BORDER_ZONE))
    return clean_mask(mask, (fix.get("minArea", 22)) * SCALE * SCALE), n


def white_glyph_mask(rgb, box):
    img, _ = crop_scaled(rgb, box)
    n = img.size[0] * SCALE
    arr = np.asarray(img.resize((n, n), Image.LANCZOS)).astype(np.float32)
    arr = ndi.gaussian_filter(arr, sigma=(0.55 * SCALE, 0.55 * SCALE, 0))
    mask = (arr.mean(2) > 200) & (arr.max(2) - arr.min(2) < 40)
    mask = drop_border_components(mask, int(n * BORDER_ZONE))
    return clean_mask(mask, 22 * SCALE * SCALE)


def fmt(v):
    s = f"{round(v, 1):.1f}".rstrip("0").rstrip(".")
    if s == "-0":
        s = "0"
    if s.startswith("0."):
        s = s[1:]
    elif s.startswith("-0."):
        s = "-" + s[2:]
    return s


def join_numbers(nums):
    out = ""
    for s in nums:
        if out and not (s.startswith("-") or (s.startswith(".") and "." in last)):
            out += " "
        out += s
        last = s
    return out


def r1(v):
    return round(v * 10) / 10


def trace_path(mask, n, turdsize):
    k = VIEW / n
    bitmap = potrace.Bitmap(~mask)
    traced = bitmap.trace(turdsize=turdsize, alphamax=1.0, opticurve=True, opttolerance=0.35)
    parts = []
    for curve in traced:
        sx, sy = r1(curve.start_point.x * k), r1(curve.start_point.y * k)
        cmd = [f"M{join_numbers([fmt(sx), fmt(sy)])}"]
        px, py = sx, sy
        for seg in curve:
            if seg.is_corner:
                cx, cy = r1(seg.c.x * k), r1(seg.c.y * k)
                ex, ey = r1(seg.end_point.x * k), r1(seg.end_point.y * k)
                cmd.append("l" + join_numbers([fmt(cx - px), fmt(cy - py), fmt(ex - cx), fmt(ey - cy)]))
            else:
                ax, ay = r1(seg.c1.x * k), r1(seg.c1.y * k)
                bx, by = r1(seg.c2.x * k), r1(seg.c2.y * k)
                ex, ey = r1(seg.end_point.x * k), r1(seg.end_point.y * k)
                cmd.append(
                    "c" + join_numbers([fmt(ax - px), fmt(ay - py), fmt(bx - px), fmt(by - py), fmt(ex - px), fmt(ey - py)])
                )
            px, py = ex, ey
        parts.append("".join(cmd) + "z")
    return "".join(parts)


def hexcolor(c):
    return "#" + "".join(f"{int(round(max(0, min(255, v)))):02X}" for v in c)


def bg_bands(rgb, box):
    img, _ = crop_scaled(rgb, box)
    arr = np.asarray(img).astype(np.float32)
    n = arr.shape[0]
    lum = arr.mean(2)
    sat = arr.max(2) - arr.min(2)
    not_glyph = ~((lum > 200) & (sat < 40))
    not_glyph = ndi.binary_erosion(not_glyph, iterations=3)

    def band(y0, y1):
        region = np.zeros_like(not_glyph)
        region[int(n * y0) : int(n * y1), int(n * 0.2) : int(n * 0.8)] = True
        return np.median(arr[region & not_glyph], axis=0)

    return band(0.06, 0.12), band(0.88, 0.94)


def sample_base(rgb, box):
    top, bottom = bg_bands(rgb, box)
    return hexcolor((top + bottom) / 2)


def sample_accent(rgb, box):
    img, _ = crop_scaled(rgb, box)
    arr = np.asarray(img).astype(np.float32)
    n = arr.shape[0]
    mask = arr.max(2) > 95
    mask = drop_border_components(mask, int(n * BORDER_ZONE))
    mask = ndi.binary_erosion(mask, iterations=3)
    return hexcolor(np.median(arr[mask], axis=0))


def color_pair(app):
    return next(pair for pair in COLOR_SHEETS if any(app in row for row in SHEET_GRIDS[pair[0]]))


def mask_iou(a, b):
    if a.shape != b.shape:
        b = np.asarray(Image.fromarray(b).resize(a.shape[::-1], Image.NEAREST))
    return float((a & b).sum() / max(1, (a | b).sum()))


def ts_glyphs(glyphs):
    lines = [
        "// Generated by tools/icons/build_icons.py",
        "export interface AppGlyph {",
        "  viewBox: string;",
        "  paths: string[];",
        "}",
        "",
        "export const APP_GLYPHS: Record<string, AppGlyph> = {",
    ]
    for app in APP_ORDER:
        lines.append(f'  {app}: {{ viewBox: "0 0 {VIEW} {VIEW}", paths: {json.dumps(glyphs[app])} }},')
    lines.append("};")
    return "\n".join(lines) + "\n"


def ts_colors(colors):
    stops = DARK_DESIGN["tile"]
    dark_bg = f"linear-gradient(180deg, {stops[0]} 0%, {stops[1]} 50%, {stops[2]} 100%)"
    lines = [
        "// Generated by tools/icons/build_icons.py (design tables in tools/icons/sources.py)",
        "export interface AppIconColors {",
        "  /** Default look tile background. */",
        "  bg: string;",
        "  /** Default look glyph fill, top and bottom of the glyph. */",
        "  glyph: string;",
        "  glyphBottom: string;",
        "  /** Default look glyph shadow (offset copy of the glyph path). */",
        "  shadow: string;",
        "  /** Dark look glyph fill, top and bottom of the glyph. */",
        "  accentTop: string;",
        "  accent: string;",
        "}",
        "",
        f'export const ICON_SHEEN = "{FINISH["sheen"]}";',
        f'export const ICON_RIM = "{FINISH["rim"]}";',
        f'export const DARK_ICON_BG = "{dark_bg}";',
        f'export const DARK_ICON_SHEEN = "{FINISH["darkSheen"]}";',
        f'export const DARK_ICON_RIM = "{FINISH["darkRim"]}";',
        f'export const DARK_GLYPH_SHADOW = "{FINISH["darkShadow"]}";',
        "/** Glyph shadow offset in glyph viewBox units (0 0 100 100). */",
        f'export const GLYPH_SHADOW_DY = {FINISH["shadowDy"]};',
        "",
        "export const APP_ICON_COLORS: Record<string, AppIconColors> = {",
    ]
    for app in APP_ORDER:
        c = colors[app]
        fields = ", ".join(f'{k}: "{c[k]}"' for k in ("bg", "glyph", "glyphBottom", "shadow", "accentTop", "accent"))
        lines.append(f"  {app}: {{ {fields} }},")
    lines.append("};")
    return "\n".join(lines) + "\n"


def nudge(frame, fix):
    """fixes.json "nudge": {"scale": 1.02, "dx": 0.5, "dy": -1} scales about the tile center, dx/dy in view units."""
    k, dx, dy = fix.get("scale", 1), fix.get("dx", 0) / VIEW, fix.get("dy", 0) / VIEW
    return {**frame, "s": frame["s"] * k, "tx": 0.5 - (0.5 - frame["tx"]) * k + dx, "ty": 0.5 - (0.5 - frame["ty"]) * k + dy}


def main():
    only = set(sys.argv[1:])
    fixes = json.load(open(FIXES_PATH, encoding="utf-8")) if os.path.exists(FIXES_PATH) else {}
    os.makedirs(os.path.join(OUT_DIR, "crops"), exist_ok=True)
    os.makedirs(os.path.join(OUT_DIR, "masks"), exist_ok=True)

    sheets = {name: load_rgb(name) for name in SHEET_GRIDS}
    tiles = {}
    for name, grid in SHEET_GRIDS.items():
        boxes = detect_tiles(sheets[name], len(grid), len(grid[0]))
        for r, row in enumerate(grid):
            for c, app in enumerate(row):
                tiles[(name, app)] = boxes[r][c]
                if name in ("clearLight",) + tuple(p for pair in COLOR_SHEETS for p in pair) and (not only or app in only):
                    img, _ = crop_scaled(sheets[name], boxes[r][c])
                    img.save(os.path.join(OUT_DIR, "crops", f"{app}_{name}.png"))
    cells = split_cells(load_alpha(GLYPH_SHEET), GLYPH_GRID)

    glyph_file = os.path.join(OUT_DIR, "glyphs.json")
    glyphs = json.load(open(glyph_file, encoding="utf-8")) if os.path.exists(glyph_file) else {}
    meta_file = os.path.join(OUT_DIR, "meta.json")
    old_meta = json.load(open(meta_file, encoding="utf-8")) if os.path.exists(meta_file) else {}
    report, frames = {}, dict(old_meta.get("frames", {}))
    for app in APP_ORDER:
        if only and app not in only:
            continue
        fix = fixes.get(app, {})
        default_sheet = color_pair(app)[0]
        target = white_glyph_mask(sheets[default_sheet], tiles[(default_sheet, app)])
        light, n = glyph_mask(sheets["clearLight"], tiles[("clearLight", app)], "light", fix.get("clearLight", {}))
        source = fix.get("source", "alpha")
        fit = None
        if source == "alpha":
            frame = fit_frame(cells[app], target)
            fit = frame["iou"]
            frame = nudge(frame, fix.get("nudge", {}))
            frames[app] = frame
            mask, size = place(cells[app], frame, TRACE_SIZE), TRACE_SIZE
            turd = int(20 * (TRACE_SIZE / 300) ** 2)
        else:
            mask, size = light, n
            if source == "tintedDark":
                mask, _ = glyph_mask(sheets["tintedDark"], tiles[("tintedDark", app)], "dark", fix.get("tintedDark", {}))
            turd = int(20 * SCALE * SCALE)
        Image.fromarray((mask * 255).astype(np.uint8)).save(os.path.join(OUT_DIR, "masks", f"{app}.png"))
        glyphs[app] = [trace_path(mask, size, turd)]
        report[app] = {
            "source": source,
            "fit": None if fit is None else round(fit, 3),
            "iouClear": round(mask_iou(mask, light), 3),
            "iouDefault": round(mask_iou(mask, target), 3),
            "bytes": len(glyphs[app][0]),
        }
        print(f"{app:11s} {source:6s} fit={report[app]['fit']} iouClear={report[app]['iouClear']:.3f} "
              f"iouDefault={report[app]['iouDefault']:.3f} bytes={report[app]['bytes']}")
    json.dump(glyphs, open(glyph_file, "w", encoding="utf-8"))

    colors = {}
    for app in APP_ORDER:
        default_sheet, dark_sheet = color_pair(app)
        base = sample_base(sheets[default_sheet], tiles[(default_sheet, app)])
        accent = sample_accent(sheets[dark_sheet], tiles[(dark_sheet, app)])
        tile = tile_design(app, base)
        accent_top, accent = dark_accent(app, accent)
        colors[app] = {"base": base, **tile, "accentTop": accent_top, "accent": accent}
        print(f"{app:11s} base={tile['base']} stops={' '.join(tile['stops'])} accent={accent_top}>{accent}")
    report = {**old_meta.get("report", {}), **report} if only else report
    json.dump({"tiles": {f"{k[0]}:{k[1]}": v for k, v in tiles.items()}, "report": report, "frames": frames, "colors": colors},
              open(meta_file, "w", encoding="utf-8"), indent=1)

    missing = [a for a in APP_ORDER if a not in glyphs]
    if missing:
        print("glyphs missing, run without filters:", missing)
        return
    lib = os.path.join(UI_ROOT, "src", "lib")
    with open(os.path.join(lib, "appGlyphs.ts"), "w", encoding="utf-8", newline="\n") as f:
        f.write(ts_glyphs(glyphs))
    with open(os.path.join(lib, "appIconColors.ts"), "w", encoding="utf-8", newline="\n") as f:
        f.write(ts_colors(colors))
    print("wrote src/lib/appGlyphs.ts and src/lib/appIconColors.ts")


if __name__ == "__main__":
    main()
