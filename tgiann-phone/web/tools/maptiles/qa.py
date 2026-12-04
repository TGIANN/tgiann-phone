"""QA sheets for the built tiles: mosaics per style and zoom with landmark markers, plus the Legion Square tile.

Tile indices come from Leaflet's CRS.Simple maths with the Rota transformation (LatLng = [gameY, gameX]),
so a marker landing on its landmark proves the indexing the app uses.

Usage: python qa.py [out_dir]   (default tools/maptiles/out)
"""

import math
import os
import sys

from PIL import Image, ImageDraw

from build_tiles import DEFAULT_OUT, STYLES, TILE, hex_rgb

WIDTH, HEIGHT = 16384, 24576
MIN_X, MAX_Y = -4140, 8400
SPAN_X, SPAN_Y = 9000, 13500
A = WIDTH / (SPAN_X * 128)
B = -MIN_X * WIDTH / (SPAN_X * 128)
C = -HEIGHT / (SPAN_Y * 128)
D = MAX_Y * HEIGHT / (SPAN_Y * 128)

LANDMARKS = {
    "Legion Square": (195, -933),
    "LSIA": (-1037, -2737),
    "Sandy Shores airfield": (1747, 3273),
    "Paleto Bay": (-150, 6400),
    "Mount Chiliad": (450, 5566),
    "Del Perro Pier": (-1850, -1230),
}


def leaflet_pixel(game_x, game_y, zoom):
    scale = 2 ** zoom
    return scale * (A * game_x + B), scale * (C * game_y + D)


def leaflet_tile(game_x, game_y, zoom):
    px, py = leaflet_pixel(game_x, game_y, zoom)
    return math.floor(px / TILE), math.floor(py / TILE), px % TILE, py % TILE


def grid_size(zoom):
    scale = 2 ** (7 - zoom)
    return math.ceil(WIDTH / scale / TILE), math.ceil(HEIGHT / scale / TILE)


def open_tile(style_dir, zoom, x, y, sea):
    path = os.path.join(style_dir, str(zoom), str(x), "%d.webp" % y)
    if os.path.exists(path):
        return Image.open(path).convert("RGB"), True
    return Image.new("RGB", (TILE, TILE), sea), False


def mosaic(style_dir, zoom, sea, outline):
    nx, ny = grid_size(zoom)
    sheet = Image.new("RGB", (nx * TILE, ny * TILE), sea)
    draw = ImageDraw.Draw(sheet)
    for x in range(nx):
        for y in range(ny):
            tile, present = open_tile(style_dir, zoom, x, y, sea)
            sheet.paste(tile, (x * TILE, y * TILE))
            if outline and not present:
                draw.rectangle((x * TILE, y * TILE, (x + 1) * TILE - 1, (y + 1) * TILE - 1), outline=(255, 0, 255))
    return sheet


def mark(draw, px, py, label, radius):
    draw.ellipse((px - radius, py - radius, px + radius, py + radius), outline=(255, 0, 0), width=max(2, radius // 3))
    draw.text((px + radius + 3, py - 6), label, fill=(255, 0, 0))


def main():
    out_dir = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
    os.makedirs(out_dir, exist_ok=True)
    lx, ly = LANDMARKS["Legion Square"]
    tx, ty, ox, oy = leaflet_tile(lx, ly, 5)
    direct_x = (lx - MIN_X) / SPAN_X * WIDTH / 4
    direct_y = (MAX_Y - ly) / SPAN_Y * HEIGHT / 4
    print("transformation a=%.7f b=%.4f c=%.7f d=%.4f" % (A, B, C, D))
    print("Legion Square z5 -> tile (%d, %d), offset (%.1f, %.1f); image pixel check (%.1f, %.1f)" % (
        tx, ty, ox, oy, direct_x, direct_y))

    for style, (_, sea_hex) in STYLES.items():
        sea = hex_rgb(sea_hex)
        style_dir = os.path.join(DEFAULT_OUT, style)
        for zoom, view_scale in ((2, 2.0), (5, 0.25)):
            sheet = mosaic(style_dir, zoom, sea, outline=zoom == 5)
            if view_scale != 1:
                sheet = sheet.resize((int(sheet.width * view_scale), int(sheet.height * view_scale)), Image.LANCZOS)
            draw = ImageDraw.Draw(sheet)
            for label, (gx, gy) in LANDMARKS.items():
                px, py = leaflet_pixel(gx, gy, zoom)
                mark(draw, px * view_scale, py * view_scale, label, 6)
            sheet.save(os.path.join(out_dir, "TP_mosaic_z%d_%s.png" % (zoom, style)))

        near = Image.new("RGB", (3 * TILE, 3 * TILE), sea)
        draw = ImageDraw.Draw(near)
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                tile, _ = open_tile(style_dir, 5, tx + dx, ty + dy, sea)
                near.paste(tile, ((dx + 1) * TILE, (dy + 1) * TILE))
        draw.rectangle((TILE, TILE, 2 * TILE - 1, 2 * TILE - 1), outline=(255, 0, 255))
        mark(draw, TILE + ox, TILE + oy, "Legion Square z5 %d/%d" % (tx, ty), 10)
        near = near.resize((near.width * 2, near.height * 2), Image.LANCZOS)
        near.save(os.path.join(out_dir, "TP_legion_z5_%s.png" % style))
    print("sheets written to %s" % out_dir)


if __name__ == "__main__":
    main()
