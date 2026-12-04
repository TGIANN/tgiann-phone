import math

import numpy as np

from sources import DARK_DESIGN, DESIGN, DESIGN_DEFAULTS, GRAPHITE_CHROMA, SYSTEM_COLORS


def _lin(c):
    c = c / 255
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def _gam(c):
    c = np.where(c <= 0.0031308, 12.92 * c, 1.055 * np.abs(c) ** (1 / 2.4) - 0.055)
    return c * 255


def hex_rgb(h):
    return np.array([int(h[i : i + 2], 16) for i in (1, 3, 5)], dtype=np.float64)


def rgb_hex(c):
    return "#" + "".join(f"{int(round(max(0, min(255, v)))):02X}" for v in c)


def rgb_oklch(rgb):
    r, g, b = _lin(np.asarray(rgb, dtype=np.float64))
    l = (0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b) ** (1 / 3)
    m = (0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b) ** (1 / 3)
    s = (0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b) ** (1 / 3)
    L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s
    a = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s
    bb = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s
    return L, math.hypot(a, bb), math.degrees(math.atan2(bb, a)) % 360


def _oklch_lin(L, C, h):
    a, b = C * math.cos(math.radians(h)), C * math.sin(math.radians(h))
    l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
    m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
    s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3
    return np.array([
        4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
        -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
        -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s,
    ])


def oklch_rgb(L, C, h):
    """OKLCH to sRGB, chroma reduced until the color fits the gamut."""
    L = min(max(L, 0.0), 1.0)
    lo, hi = 0.0, C
    if np.all((_oklch_lin(L, C, h) >= -1e-4) & (_oklch_lin(L, C, h) <= 1 + 1e-4)):
        return _gam(np.clip(_oklch_lin(L, C, h), 0, 1))
    for _ in range(24):
        mid = (lo + hi) / 2
        lin = _oklch_lin(L, mid, h)
        if np.all((lin >= 0) & (lin <= 1)):
            lo = mid
        else:
            hi = mid
    return _gam(np.clip(_oklch_lin(L, lo, h), 0, 1))


def hue_shift(h):
    """Default top/bottom hue drift: the top leans toward the brighter neighbour hue tiles."""
    for lo, hi, top, bottom in DESIGN_DEFAULTS["hueDrift"]:
        if lo <= h < hi:
            return top, bottom
    return 0, 0


def _stop(L, C, h, spec):
    return oklch_rgb(L + spec[0], C * spec[1], (h + spec[2]) % 360)


def lerp_oklch(a, b, t):
    dh = ((b[2] - a[2] + 180) % 360) - 180
    return a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (a[2] + dh * t) % 360


def palette_hex(value, mode):
    """A hex color, or an SYSTEM_COLORS name resolved for mode 0 (light) or 1 (dark)."""
    return SYSTEM_COLORS[value][mode] if value in SYSTEM_COLORS else value


def tile_design(app, base_hex):
    """Default look for one app: 3-stop vertical gradient (top lighter and hue-drifted, bottom deeper),
    glyph colors and the glyph shadow tint. Tweak through DESIGN[app] in sources.py."""
    spec = DESIGN.get(app, {})
    system = DESIGN_DEFAULTS["systemTile"] if "system" in spec else {}
    d = {**DESIGN_DEFAULTS["tile"], **system, **spec}
    base = d.get("base") or spec.get("system") or base_hex
    base = palette_hex(base, 0)
    L, C, h = rgb_oklch(hex_rgb(base))
    graphite = C < 0.02
    if graphite:
        h, C = DESIGN_DEFAULTS["graphiteHue"], GRAPHITE_CHROMA
    L, C = L + d["lift"], C * (1 if graphite else d["chroma"])
    top_dh, bottom_dh = (0, 0) if graphite else hue_shift(h)
    top = (L + d["top"][0], C * d["top"][1], (h + d["top"][2] + top_dh) % 360)
    bottom = (L + d["bottom"][0], C * d["bottom"][1], (h + d["bottom"][2] + bottom_dh) % 360)
    mid = lerp_oklch(top, bottom, 0.5)
    stops = [rgb_hex(oklch_rgb(*top)), rgb_hex(oklch_rgb(*mid)), rgb_hex(oklch_rgb(*bottom))]
    bg = f"linear-gradient(180deg, {stops[0]} 0%, {stops[1]} 50%, {stops[2]} 100%)"
    glyph = d.get("glyph", "#FFFFFF")
    bottom_rgb = oklch_rgb(*bottom)
    glyph_bottom = d.get("glyphBottom") or rgb_hex(hex_rgb(glyph) + (bottom_rgb - hex_rgb(glyph)) * d["glyphTintBottom"])
    shade = oklch_rgb(max(0.0, bottom[0] - 0.25), bottom[1], bottom[2])
    shadow = "rgba({},{},{},{})".format(*[int(round(v)) for v in shade], d["shadowAlpha"]) if d["shadowAlpha"] else ""
    return {"base": base, "bg": bg, "glyph": glyph, "glyphBottom": glyph_bottom, "shadow": shadow, "stops": stops}


def dark_accent(app, accent_hex):
    """Dark look glyph gradient: the accent at the bottom (override, dark system color or the sampled one),
    a lifted and hue-drifted top."""
    d = {**DARK_DESIGN["accent"], **DARK_DESIGN.get("apps", {}).get(app, {})}
    accent_hex = palette_hex(d.get("accent") or DESIGN.get(app, {}).get("system") or accent_hex, 1)
    L, C, h = rgb_oklch(hex_rgb(accent_hex))
    if C < 0.02:
        return rgb_hex(oklch_rgb(L + d["top"][0], C, h)), accent_hex
    top_dh, _ = hue_shift(h)
    top = rgb_hex(oklch_rgb(L + d["top"][0], C * d["top"][1], (h + d["top"][2] + top_dh * d["hueFollow"]) % 360))
    return top, accent_hex
