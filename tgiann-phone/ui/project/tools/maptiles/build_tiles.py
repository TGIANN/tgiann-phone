"""Builds the map tile pyramid tgiann-phone-lib/maptiles/<style>/<z>/<x>/<y>.webp from the esc-map minimap PNGs.

The six 8192 px sources (rows north->south, columns west->east) form a 16384 x 24576 image at zoom 7.
Each source is composited over the style's sea colour and downsampled on its own, so the stitched image
only ever exists at zoom MAX_ZOOM or lower. Tiles that are pure sea are not written: the map shows the
sea colour behind the tiles.
"""

import argparse
import json
import math
import os
import shutil
import time

import numpy as np
from PIL import Image

Image.MAX_IMAGE_PIXELS = None

HERE = os.path.dirname(os.path.abspath(__file__))
UI_ROOT = os.path.normpath(os.path.join(HERE, "..", ".."))
DEFAULT_SRC = os.path.normpath(os.path.join(UI_ROOT, "..", "..", "..", "..", "tgiann-esc-map", "ui", "project", "map"))
DEFAULT_OUT = os.path.normpath(os.path.join(UI_ROOT, "..", "..", "..", "tgiann-phone-lib", "maptiles"))
SEA_TILES_TS = os.path.join(UI_ROOT, "src", "lib", "maps", "seaTiles.ts")
REPORT_PATH = os.path.join(HERE, "out", "report.json")

STYLES = {
    "day": ("DAY", "#3F8FD8"),
    "night": ("NIGHT", "#0B1830"),
}
ROWS, COLS, SRC_SIZE = 3, 2, 8192
FULL_ZOOM = 7
MAX_ZOOM = 5
MIN_ZOOM = 0
TILE = 256
QUALITY = 95
METHOD = 6
SEA_TOLERANCE = 2


def hex_rgb(value):
    return tuple(int(value[i : i + 2], 16) for i in (1, 3, 5))


def load_level(src_dir, folder, sea, zoom):
    part = SRC_SIZE >> (FULL_ZOOM - zoom)
    canvas = Image.new("RGB", (COLS * part, ROWS * part), sea)
    for row in range(ROWS):
        for col in range(COLS):
            path = os.path.join(src_dir, folder, "minimap_sea_%d_%d.png" % (row, col))
            source = Image.open(path).convert("RGBA")
            flat = Image.new("RGB", source.size, sea)
            flat.paste(source, (0, 0), source)
            del source
            canvas.paste(flat.resize((part, part), Image.LANCZOS, reducing_gap=3.0), (col * part, row * part))
            del flat
    return canvas


def write_level(image, sea, zoom, out_dir, quality):
    width, height = image.size
    nx, ny = math.ceil(width / TILE), math.ceil(height / TILE)
    sea_arr = np.array(sea, dtype=np.int16)
    written, skipped, size = 0, [], 0
    for x in range(nx):
        for y in range(ny):
            box = (x * TILE, y * TILE, min(width, (x + 1) * TILE), min(height, (y + 1) * TILE))
            tile = Image.new("RGB", (TILE, TILE), sea)
            tile.paste(image.crop(box), (0, 0))
            diff = np.abs(np.asarray(tile, dtype=np.int16) - sea_arr).max()
            if diff <= SEA_TOLERANCE:
                skipped.append([x, y])
                continue
            folder = os.path.join(out_dir, str(zoom), str(x))
            os.makedirs(folder, exist_ok=True)
            path = os.path.join(folder, "%d.webp" % y)
            tile.save(path, "WEBP", quality=quality, method=METHOD)
            written += 1
            size += os.path.getsize(path)
    return {"grid": [nx, ny], "written": written, "skipped": skipped, "bytes": size}


def build_style(style, src_dir, out_root, quality):
    folder, sea_hex = STYLES[style]
    sea = hex_rgb(sea_hex)
    out_dir = os.path.join(out_root, style)
    shutil.rmtree(out_dir, ignore_errors=True)
    started = time.time()
    image = load_level(src_dir, folder, sea, MAX_ZOOM)
    levels = {}
    for zoom in range(MAX_ZOOM, MIN_ZOOM - 1, -1):
        levels[zoom] = write_level(image, sea, zoom, out_dir, quality)
        info = levels[zoom]
        print("%s z%d: %dx%d tiles, %d written, %d sea skipped, %.2f MB" % (
            style, zoom, info["grid"][0], info["grid"][1], info["written"], len(info["skipped"]), info["bytes"] / 1048576), flush=True)
        if zoom > MIN_ZOOM:
            image = image.resize((max(1, image.width // 2), max(1, image.height // 2)), Image.LANCZOS)
    print("%s done in %.0f s" % (style, time.time() - started), flush=True)
    return {"sea": sea_hex, "levels": levels}


def sea_keys(style_report):
    keys = []
    for zoom in sorted(style_report["levels"], key=int):
        keys.extend("%s/%d/%d" % (zoom, x, y) for x, y in style_report["levels"][zoom]["skipped"])
    return " ".join(keys)


def write_sea_json(styles, out):
    """Writes the skipped pure-sea tiles next to the tiles for pages outside the phone UI (tgiann-phone-apps)."""
    path = os.path.join(out, "sea.json")
    with open(path, "w", encoding="utf-8", newline="
") as handle:
        json.dump({style: sea_keys(styles[style]) for style in sorted(styles)}, handle)
    print("wrote %s" % path)


def write_sea_tiles(styles, path=SEA_TILES_TS):
    """Writes the skipped pure-sea tiles as "z/x/y" sets so the tile layer never requests them."""
    names, consts, entries = {}, [], []
    for style in sorted(styles):
        keys = sea_keys(styles[style])
        if keys not in names:
            names[keys] = "SEA_%d" % len(names)
            consts.append('const %s: ReadonlySet<string> = new Set("%s".split(" ").filter(Boolean));' % (names[keys], keys))
        entries.append("  %s: %s," % (style, names[keys]))
    lines = [
        "// Generated by tools/maptiles/build_tiles.py",
        'import type { MapStyle } from "@/types/maps";',
        "",
        *consts,
        "",
        '/** Built-in tiles that were not shipped because they are pure sea, keyed "z/x/y". */',
        "export const SEA_TILES: Record<MapStyle, ReadonlySet<string>> = {",
        *entries,
        "};",
        "",
    ]
    with open(path, "w", encoding="utf-8", newline="\n") as handle:
        handle.write("\n".join(lines))
    print("wrote %s" % os.path.relpath(path, UI_ROOT))


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--src", default=DEFAULT_SRC, help="esc-map map folder holding DAY/ and NIGHT/")
    parser.add_argument("--out", default=DEFAULT_OUT, help="output folder (tgiann-phone-lib/maptiles)")
    parser.add_argument("--quality", type=int, default=QUALITY, help="lossy WebP quality")
    parser.add_argument("--styles", nargs="+", default=list(STYLES), choices=list(STYLES))
    parser.add_argument("--sea-only", action="store_true", help="only rewrite src/lib/maps/seaTiles.ts and sea.json from out/report.json")
    args = parser.parse_args()

    if args.sea_only:
        with open(REPORT_PATH, encoding="utf-8") as handle:
            styles = json.load(handle)["styles"]
        write_sea_tiles(styles)
        write_sea_json(styles, args.out)
        return

    report = {}
    if os.path.exists(REPORT_PATH):
        with open(REPORT_PATH, encoding="utf-8") as handle:
            report = {style: data for style, data in json.load(handle)["styles"].items() if style in STYLES}
    for style in args.styles:
        report[style] = build_style(style, args.src, args.out, args.quality)

    total_bytes = sum(level["bytes"] for style in report.values() for level in style["levels"].values())
    total_files = sum(level["written"] for style in report.values() for level in style["levels"].values())
    print("total: %d files, %.2f MB, quality %d" % (total_files, total_bytes / 1048576, args.quality))
    os.makedirs(os.path.join(HERE, "out"), exist_ok=True)
    with open(REPORT_PATH, "w", encoding="utf-8") as handle:
        json.dump({"quality": args.quality, "files": total_files, "bytes": total_bytes, "styles": report}, handle)
    write_sea_tiles(report)
    write_sea_json(report, args.out)


if __name__ == "__main__":
    main()
