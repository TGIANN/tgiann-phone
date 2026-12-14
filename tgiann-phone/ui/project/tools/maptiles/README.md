# Rota map tile pipeline

Builds `tgiann-phone-lib/maptiles/<style>/<z>/<x>/<y>.webp` (256 px WebP, zoom 0..5, styles `day` and `night`) from
the esc-map minimap PNGs. tgiann-phone and tgiann-phone-apps load them from
`https://cfx-nui-tgiann-phone-lib/maptiles/{style}/{z}/{x}/{y}.webp`; the Vite dev servers serve the same folder at `/maptiles`.

## Setup (once)

```sh
cd tools/maptiles
python -m venv .venv
.venv/Scripts/python -m pip install numpy pillow
```

## Run

```sh
cd tools/maptiles
.venv/Scripts/python build_tiles.py                  # both styles, wipes and rewrites tgiann-phone-lib/maptiles/<style>
.venv/Scripts/python build_tiles.py --styles night   # one style
.venv/Scripts/python build_tiles.py --quality 90     # other WebP quality (default 95)
.venv/Scripts/python build_tiles.py --sea-only       # only rewrite src/lib/maps/seaTiles.ts and sea.json from out/report.json
.venv/Scripts/python qa.py [out_dir]                 # QA sheets, default out/
```

`--src` points at another esc-map `map` folder (default `../../../../tgiann-esc-map/ui/project/map`, read only), `--out`
at another output folder. A run takes about 20 s per style and writes `out/report.json` (per zoom: grid,
written count, skipped sea tiles, bytes) plus `src/lib/maps/seaTiles.ts` and `maptiles/sea.json` (the same list for tgiann-phone-apps). A one-style run keeps the other style's
entries from the previous report.

## Geometry

Sources: `map/DAY|NIGHT/minimap_sea_<row>_<col>.png`, 8192 px each, rows 0..2 north to south, columns 0..1
west to east, 4500 m per source. Together they are one 16384 x 24576 image at zoom 7 covering game X -4140..4860
and Y 8400..-5100. Zoom z is that image scaled by 2^(z-7): zoom 5 is 4096 x 6144 (16 x 24 tiles), zoom 0 is
128 x 192 (one tile). Tile (x, y) at zoom z holds image pixels [256x, 256x+256) x [256y, 256y+256) with y
growing south, which is what Leaflet `CRS.Simple` requests with the transformation
`(16384/(9000*128), 4140*16384/(9000*128), -24576/(13500*128), 8400*24576/(13500*128))` and LatLng
`[gameY, gameX]`. The last row/column at zoom 0 and 1 is padded with sea.

## Steps

1. Each source is composited over the style's sea colour (transparent open sea and the translucent sea
   bands become the flat sea colour, the coast ring stays lighter) and downsampled with Lanczos to its zoom 5
   size, so the full 16384 x 24576 image is never held in memory.
2. The zoom 5 image is cut into tiles, then halved (Lanczos) for each lower zoom.
3. A tile whose pixels are all within 2 levels of the sea colour is not written; the map shows the sea
   colour behind the tiles.
4. The skipped tiles are written to `src/lib/maps/seaTiles.ts` as `"z/x/y"` sets per style. With the built-in
   tile url the tile layer serves those keys as a transparent 1 px GIF instead of requesting them (a config
   `tileUrl` still requests every tile). Rebuild the UI after the file changes.

Sea colours (map background): day `#3F8FD8`, night `#0B1830` (the esc-map `gta_soft` / `deep_navy` palettes
the sources were rendered with). Change `STYLES` in `build_tiles.py` if the sources are recoloured.
