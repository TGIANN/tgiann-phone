import os

SRC_DIR = os.environ.get("ICON_SRC_DIR", os.path.join(os.path.expanduser("~"), "Downloads"))

SHEETS = {
    "default15": "ChatGPT Görseli 26 Eyl 2026 04_46_24.png",
    "dark15": "ChatGPT Görseli 26 Eyl 2026 04_46_08.png",
    "default10": "ChatGPT Görseli 26 Eyl 2026 04_00_39-1.png",
    "dark10": "ChatGPT Görseli 26 Eyl 2026 04_00_40-2.png",
    "tintedLight": "ChatGPT Görseli 26 Eyl 2026 04_08_30-1.png",
    "tintedDark": "ChatGPT Görseli 26 Eyl 2026 04_08_31-2.png",
    "clearLight": "ChatGPT Görseli 26 Eyl 2026 04_08_32-3.png",
    "clearDark": "ChatGPT Görseli 26 Eyl 2026 04_08_32-4.png",
    "glyphs": "ChatGPT Görseli 26 Eyl 2026 14_03_21.png",
}

GRID_25 = [
    ["voice", "contacts", "appmarket", "notes", "gallery"],
    ["mail", "calendar", "calculator", "bank", "billing"],
    ["kiwi", "phone", "messages", "settings", "camera"],
    ["heyo", "rota", "parkly", "vibe", "veil"],
    ["tick", "loopi", "saripazar", "askly", "backstage"],
]

GRID_15 = GRID_25[:3]

GRID_10 = GRID_25[3:]

SHEET_GRIDS = {
    "default15": GRID_15,
    "dark15": GRID_15,
    "default10": GRID_10,
    "dark10": GRID_10,
    "tintedLight": GRID_25,
    "tintedDark": GRID_25,
    "clearLight": GRID_25,
    "clearDark": GRID_25,
}

# Sheet pairs the colors come from: bg sampled from the first (default look), accent from the second
# (glyph on the dark tile). Each app reads the pair whose grid lists it.
COLOR_SHEETS = [("default15", "dark15"), ("default10", "dark10")]

# Clean glyph art: black glyphs on a real alpha channel, 5x5 in GRID_25 order. The alpha is the mask;
# each glyph is placed in the tile frame where the app's default sheet draws it (best IoU fit).
GLYPH_SHEET = "glyphs"
GLYPH_GRID = GRID_25

APP_ORDER = [app for row in GRID_25 for app in row]

# system colors: (light mode, dark mode). An app with DESIGN[app]["system"] takes its Default tile base from
# the light value and its Dark look glyph accent from the dark value. DESIGN[app]["base"] and
# DARK_DESIGN["apps"][app]["accent"] (hex or palette name) override either one.
SYSTEM_COLORS = {
    "red": ("#FF3B30", "#FF453A"),
    "orange": ("#FF9500", "#FF9F0A"),
    "yellow": ("#FFCC00", "#FFD60A"),
    "green": ("#34C759", "#30D158"),
    "mint": ("#00C7BE", "#63E6E2"),
    "teal": ("#30B0C7", "#40CBE0"),
    "cyan": ("#32ADE6", "#64D2FF"),
    "blue": ("#007AFF", "#0A84FF"),
    "indigo": ("#5856D6", "#5E5CE6"),
    "purple": ("#AF52DE", "#BF5AF2"),
    "pink": ("#FF2D55", "#FF375F"),
    "gray": ("#8E8E93", "#98989D"),
}

# Default look design. Every app starts from its base color (the system color, or the sampled sheet `bg`
# when it has no "system") and gets a 3-stop vertical OKLCH gradient:
#   anchor = (L + lift, C * chroma, h)
#   top    = anchor + (top[0] L, * top[1] C, + top[2] + hue drift deg)
#   bottom = anchor + (bottom[0] L, * bottom[1] C, + bottom[2] + hue drift deg)
# The middle stop is the OKLCH midpoint so the sRGB CSS interpolation stays clean. System apps merge
# "systemTile" over "tile": the lift puts the bottom stop just below the system color and the top clearly lighter.
# Near-neutral bases (C < 0.02) become graphite: neutral hue graphiteHue at GRAPHITE_CHROMA.
# glyph / glyphBottom: default glyph fill (top to bottom); glyphTintBottom mixes the tile's deep color into
# the glyph bottom. shadowAlpha: soft glyph shadow drawn as an offset copy of the path in the deep tile color.
DESIGN_DEFAULTS = {
    "tile": {
        "lift": 0.0,
        "chroma": 1.0,
        "top": (0.085, 0.92, 0),
        "bottom": (-0.065, 1.06, 0),
        "glyphTintBottom": 0.05,
        "shadowAlpha": 0.22,
    },
    "systemTile": {
        "top": (0.075, 0.96, 0),
        "bottom": (-0.03, 1.03, 0),
    },
    # (hue from, hue to, top drift, bottom drift) in OKLCH degrees
    "hueDrift": [
        (0, 50, 10, -4),
        (50, 100, 8, -8),
        (100, 175, -5, 5),
        (175, 225, -8, 6),
        (225, 265, -16, 6),
        (265, 295, -10, 8),
        (295, 360, 12, -6),
    ],
    "graphiteHue": 260,
}

GRAPHITE_CHROMA = 0.008

DESIGN = {
    "voice": {"system": "red"},
    "contacts": {"system": "cyan", "chroma": 1.08},
    "appmarket": {"system": "blue", "top": (0.035, 0.96, 14), "bottom": (-0.085, 1.03, 4)},
    "notes": {"system": "yellow", "top": (0.02, 0.95, -6), "bottom": (-0.11, 1.0, -14), "shadowAlpha": 0.3},
    "gallery": {"system": "purple"},
    "mail": {"system": "blue", "top": (0.12, 0.9, -12), "bottom": (-0.005, 1.0, -8)},
    "calculator": {"system": "orange", "top": (0.05, 0.96, 0), "bottom": (-0.06, 1.03, 0), "shadowAlpha": 0.26},
    "bank": {"system": "green", "base": "#1AC78B"},
    "billing": {"system": "teal", "chroma": 1.12},
    "kiwi": {"lift": 0.02, "top": (0.12, 1, 0), "bottom": (-0.09, 1, 0), "shadowAlpha": 0.3},
    "phone": {"system": "green"},
    "messages": {"system": "mint"},
    "settings": {"system": "gray", "lift": -0.08, "top": (0.1, 1, 0), "bottom": (-0.06, 1, 0)},
    "camera": {"base": "#C4C7CE", "top": (0.1, 1, 0), "bottom": (-0.1, 1, 0), "glyph": "#34363C", "glyphBottom": "#1E2024", "shadowAlpha": 0},
    "heyo": {"system": "green", "base": "#3DD66B"},
    "rota": {"system": "blue", "top": (0.075, 0.96, -8), "bottom": (-0.03, 1.03, -10)},
    "parkly": {"system": "indigo", "top": (0.075, 0.96, -8), "bottom": (-0.03, 1.03, -8)},
    "vibe": {"system": "pink"},
    "veil": {"lift": 0.0, "top": (0.12, 1, 0), "bottom": (-0.09, 1, 0), "shadowAlpha": 0.3},
    "tick": {"system": "orange", "top": (0.05, 0.96, -4), "bottom": (-0.07, 1.03, -8), "shadowAlpha": 0.26},
    "loopi": {"system": "indigo", "top": (0.075, 0.96, 8), "bottom": (-0.03, 1.03, 8)},
    "saripazar": {"system": "yellow", "top": (0.02, 0.95, -4), "bottom": (-0.13, 1.0, -22), "shadowAlpha": 0.3},
    "askly": {"system": "teal", "chroma": 1.12, "top": (0.075, 0.96, 7), "bottom": (-0.03, 1.03, 7)},
    "backstage": {"system": "red", "base": "#FF5A4E"},
}

# Dark look: one shared graphite tile, the glyph in the app accent with a lifted top.
# apps[app]["accent"] separates apps that share an system color.
DARK_DESIGN = {
    "tile": ["#2B2D31", "#1B1C1F", "#0E0F11"],
    "accent": {"top": (0.08, 0.9, 0), "hueFollow": 0.6},
    "apps": {
        "mail": {"accent": "#3AA3FF"},
        "rota": {"accent": "#26A6F2"},
        "heyo": {"accent": "#4CDB6E"},
        "bank": {"accent": "#38D9A0"},
        "parkly": {"accent": "#6A78F2"},
        "loopi": {"accent": "#7D68F0"},
        "tick": {"accent": "#FF8C1A"},
        "notes": {"top": (0.05, 0.95, -6)},
        "saripazar": {"accent": "#FFC20A", "top": (0.06, 0.95, -6)},
        "askly": {"accent": "#4AC4EC"},
        "backstage": {"accent": "#FF6B5E"},
    },
}

# Shared finish layers written to appIconColors.ts. Sizes use the phone unit var(--u).
FINISH = {
    "sheen": "radial-gradient(130% 75% at 50% 0%, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0.06) 45%, rgba(255,255,255,0) 70%)",
    "rim": "inset 0 0 0 calc(var(--u)*0.3) rgba(255,255,255,0.1), inset 0 calc(var(--u)*0.5) calc(var(--u)*0.5) rgba(255,255,255,0.16), inset 0 calc(var(--u)*-0.6) calc(var(--u)*0.8) rgba(0,0,0,0.1)",
    "darkSheen": "radial-gradient(130% 75% at 50% 0%, rgba(255,255,255,0.09) 0%, rgba(255,255,255,0.02) 50%, rgba(255,255,255,0) 72%)",
    "darkRim": "inset 0 0 0 calc(var(--u)*0.3) rgba(255,255,255,0.08), inset 0 calc(var(--u)*0.5) calc(var(--u)*0.5) rgba(255,255,255,0.07)",
    "darkShadow": "rgba(0,0,0,0.35)",
    "shadowDy": 1.4,
}
