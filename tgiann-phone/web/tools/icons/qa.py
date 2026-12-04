import json
import os
import subprocess
import sys

from sources import APP_ORDER, COLOR_SHEETS, DARK_DESIGN, FINISH, SHEET_GRIDS

HERE = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.join(HERE, "out")
TINT = "#7B61FF"


def mix(hex_color, target, amount):
    a = [int(hex_color[i : i + 2], 16) for i in (1, 3, 5)]
    b = [int(target[i : i + 2], 16) for i in (1, 3, 5)]
    return "#" + "".join(f"{round(x + (y - x) * amount):02X}" for x, y in zip(a, b))


def icon(glyph, bg, fill, rim=None, top=None, shadow=None, shell_shadow=None):
    defs, paint = "", fill
    if top:
        gid = f"g{abs(hash((bg, fill, top, glyph[0][:40])))}"
        defs = (f'<defs><linearGradient id="{gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{top}"/>'
                f'<stop offset="1" stop-color="{fill}"/></linearGradient></defs>')
        paint = f"url(#{gid})"
    under = "".join(f'<path d="{d}" fill="{shadow}" fill-rule="evenodd" transform="translate(0 {FINISH["shadowDy"]})"/>' for d in glyph) if shadow else ""
    paths = "".join(f'<path d="{d}" fill="{paint}" fill-rule="evenodd"/>' for d in glyph)
    border = f"box-shadow:inset 0 0 0 1.5px {rim};" if rim else (f"box-shadow:{shell_shadow};" if shell_shadow else "")
    return f'<div class="ic" style="background:{bg};{border}"><svg viewBox="0 0 100 100">{defs}{under}{paths}</svg></div>'


def overlay(app, glyph, sheet):
    paths = "".join(f'<path d="{d}" fill="none" stroke="#ff2d55" stroke-width=".6"/>' for d in glyph)
    return (
        f'<div class="ic ov"><img src="crops/{app}_{sheet}.png"/>'
        f'<svg viewBox="0 0 100 100">{paths}</svg></div>'
    )


def color_pair(app):
    return next(pair for pair in COLOR_SHEETS if any(app in row for row in SHEET_GRIDS[pair[0]]))


def main(out_png):
    glyphs = json.load(open(os.path.join(OUT_DIR, "glyphs.json"), encoding="utf-8"))
    meta = json.load(open(os.path.join(OUT_DIR, "meta.json"), encoding="utf-8"))
    colors = meta["colors"]
    stops = DARK_DESIGN["tile"]
    dark_bg = f"{FINISH['darkSheen']}, linear-gradient(180deg, {stops[0]} 0%, {stops[1]} 50%, {stops[2]} 100%)"
    head = ["app", "clear-light src", "trace overlay", "default overlay", "default", "default src", "dark",
            "dark src", "clear light", "clear dark", "tinted light", "tinted dark"]
    rows = []
    for app in APP_ORDER:
        g, c = glyphs[app], colors[app]
        default_sheet, dark_sheet = color_pair(app)
        rep = meta["report"].get(app, {})
        cells = [
            f'<div class="name">{app}<br/><small>fit {rep.get("fit", "")} / {rep.get("iouDefault", "")}</small></div>',
            f'<div class="ic ov"><img src="crops/{app}_clearLight.png"/></div>',
            overlay(app, g, "clearLight"),
            overlay(app, g, default_sheet),
            icon(g, f"{FINISH['sheen']}, {c['bg']}", c["glyphBottom"], top=c["glyph"], shadow=c["shadow"] or None, shell_shadow=FINISH["rim"]),
            f'<div class="ic ov"><img src="crops/{app}_{default_sheet}.png"/></div>',
            icon(g, dark_bg, c["accent"], top=c["accentTop"], shadow=FINISH["darkShadow"], shell_shadow=FINISH["darkRim"]),
            f'<div class="ic ov"><img src="crops/{app}_{dark_sheet}.png"/></div>',
            icon(g, "rgba(255,255,255,.28)", "#FFFFFF", "rgba(255,255,255,.45)"),
            icon(g, "rgba(20,20,22,.55)", "#E6E6EA", "rgba(255,255,255,.18)"),
            icon(g, f"linear-gradient(180deg,{mix(TINT, '#FFFFFF', .15)},{TINT})", mix(TINT, "#FFFFFF", .82)),
            icon(g, "linear-gradient(180deg,#2C2C2E,#1C1C1E)", TINT),
        ]
        rows.append("".join(cells))
    html = f"""<!doctype html><html><head><meta charset="utf-8"><style>
body{{--u:1.6px;margin:0;padding:16px;font:12px system-ui;color:#eee;
background:linear-gradient(135deg,#5b7fa6,#a86a8c 50%,#c9a36b)}}
.grid{{display:grid;grid-template-columns:80px repeat(11,96px);gap:10px;align-items:center}}
.h{{font-weight:600;font-size:11px;text-align:center}}
.ic{{width:96px;height:96px;border-radius:22.5%;overflow:hidden;position:relative}}
.ic svg,.ic img{{position:absolute;inset:0;width:100%;height:100%}}
.ov{{border-radius:0}}
.name{{font-weight:600}}
</style></head><body><div class="grid">
{''.join(f'<div class="h">{h}</div>' for h in head)}
{''.join(rows)}
</div></body></html>"""
    page = os.path.join(OUT_DIR, "qa.html")
    with open(page, "w", encoding="utf-8") as f:
        f.write(html)
    subprocess.run(["node", os.path.join(HERE, "qa_shot.cjs"), page, out_png], check=True)
    print("qa sheet:", out_png)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(OUT_DIR, "icons_qa.png"))
