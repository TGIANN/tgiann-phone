"""Renders the phone's built-in wallpapers into src/assets/wallpapers (1080 x 2340 WebP).

    python tools/wallpapers/build_wallpapers.py [name ...]

Needs numpy, scipy and Pillow. Los Santos reads the night map tiles of tgiann-phone-lib (TILES env, default below).
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
os.environ.setdefault("TILES", os.path.join(HERE, "..", "..", "..", "..", "[tgiann-subscription-pack]", "tgiann-phone-lib", "maptiles"))

import common  # noqa: E402
import dark  # noqa: E402
import light  # noqa: E402

ALL = ["aurora", "prism", "flow", "lossantos", "bloom", "dunes", "lagoon", "silk", "nebula", "graphite"]
OUT = os.path.join(HERE, "..", "..", "src", "assets", "wallpapers")

for name in sys.argv[1:] or ALL:
    fn = getattr(dark, name, None) or getattr(light, name)
    common.save(fn(), os.path.join(OUT, f"{name}.webp"))
    print("built", name)
