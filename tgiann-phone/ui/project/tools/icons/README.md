# App icon glyph pipeline

Turns the AI icon sheets into the vector glyphs and color table used by the icon appearance system
(default, dark, clear light/dark, tinted light/dark).

Outputs:
- `src/lib/appGlyphs.ts`: `APP_GLYPHS`, one single-color silhouette per app in a `0 0 100 100` viewBox
  (the viewBox is the source tile, so the glyph keeps the source padding and optical size).
- `src/lib/appIconColors.ts`: `APP_ICON_COLORS` per app (`bg` Default tile gradient, `glyph`/`glyphBottom`
  Default glyph fill, `shadow` glyph shadow tint, `accentTop`/`accent` Dark look glyph fill) plus the shared
  finish layers (`ICON_SHEEN`, `ICON_RIM`, `DARK_ICON_BG`, `DARK_ICON_SHEEN`, `DARK_ICON_RIM`,
  `DARK_GLYPH_SHADOW`, `GLYPH_SHADOW_DY`). `components/appIcons/iconPaint.ts` reads them.

## Setup (once)

```sh
cd tools/icons
python -m venv .venv
.venv/Scripts/python -m pip install numpy pillow scipy potracer
```

## Run

```sh
cd tools/icons
.venv/Scripts/python build_icons.py            # all apps, writes both TS files
.venv/Scripts/python build_icons.py kiwitter tick  # retrace only these apps (others come from out/glyphs.json)
.venv/Scripts/python qa.py [out.png]           # contact sheet, default out/icons_qa.png
```

Source sheets are read from `~/Downloads` (file names in `sources.py`); set `ICON_SRC_DIR` to use
another folder. `qa.py` screenshots `out/qa.html` with Playwright (`qa_shot.cjs`, override the module
path with `PLAYWRIGHT_PATH`).

## Steps

1. Tile detection: the colored sheets bake a fake checkerboard into RGB. The local luminance std (9 px
   window) is high on the checker and low inside tiles, so flat regions are opened, hole-filled and
   labelled. Component boxes are clustered into grid rows/columns and padded back by half the window.
2. Glyph art (`glyph_alpha.py`): `GLYPH_SHEET` is a clean sheet of black glyphs on a real alpha channel
   (5x5, `GLYPH_GRID`). Alpha components are assigned to a cell by their box center, so pieces that
   cross a cell edge stay with their glyph.
3. Framing: the glyph is placed in the tile frame where the app's default sheet draws its white glyph
   (`default15` / `default10`). Start from a bbox match, then a scale + offset search maximises the IoU
   against that mask (`fit` in the log). The placed alpha is rendered at `TRACE_SIZE` (bicubic) and cut
   at 50%.
4. Trace: potrace (`potracer`, alphamax 1, opttolerance 0.35), coordinates mapped to the 0..100 tile frame,
   rounded to 1 decimal and written as compact relative path data. Holes are separate subpaths, render
   with `fill-rule="evenodd"`. `iouClear` / `iouDefault` compare the result with the clear-light sheet
   and default sheet masks.
5. Colors (`design.py`): apps with a `"system"` entry in `DESIGN` take their base from the light-mode
   system color in `SYSTEM_COLORS` (or `DESIGN[app]["base"]`) and their Dark look accent from the matching
   dark-mode color (or `DARK_DESIGN["apps"][app]["accent"]`). The others (kiwitter, veil, camera, calendar) sample
   the base from the default sheet in `COLOR_SHEETS` and the accent from the matching dark sheet.
   `DESIGN_DEFAULTS` / `DESIGN` turn the base into a 3-stop vertical OKLCH gradient (top lighter and
   hue-drifted toward the brighter neighbour hue, bottom deeper); system apps merge `systemTile` so the
   bottom sits just below the system color. Near neutral bases become graphite. `DARK_DESIGN` holds the
   shared Dark tile and the accent top lift. `FINISH` holds the sheen and rim layers. Edit those tables and
   rerun `build_icons.py`.

## Per-app overrides

Create `fixes.json` next to the script when a glyph needs help:

```json
{
  "tick": { "nudge": { "scale": 1.02, "dx": 0.5, "dy": -1 } },
  "veil": { "source": "tintedDark", "tintedDark": { "threshold": 110 } }
}
```

`nudge` scales the fitted glyph about the tile center and shifts it in view units. `source` switches an
app back to the old sheet masks (`clearLight` or `tintedDark`); there `threshold` is the luminance cut
(clear light) or max-channel cut (tinted dark) and `minArea` the speck size in source pixels.
