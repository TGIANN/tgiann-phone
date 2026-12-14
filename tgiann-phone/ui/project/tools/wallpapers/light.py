"""Light and textured wallpapers: dunes, lagoon, silk, liquid, lossantos."""
import os
import numpy as np
from PIL import Image
from common import H, W, grid, hexc, smooth, mix, ramp, fbm, blur, screen, vignette

TILES = os.environ.get("TILES", "")


def dunes():
    u, v = grid()
    vh = H / W
    img = ramp(v / vh, [(0, "#2b1d5c"), (0.22, "#8a3f8f"), (0.42, "#f0766b"), (0.55, "#ffc38a")])
    sun = np.hypot((u - 0.62) / 1.0, (v - 1.02) / 1.0)
    img = screen(img, hexc("#fff1c9") * (1 - smooth(0.085, 0.09, sun))[..., None])
    img = screen(img, hexc("#ffb36b") * (np.exp(-(sun / 0.32) ** 2) * 0.55)[..., None])
    layers = [
        (1.13, 0.05, 2.2, "#c9725a", "#e9a07a"),
        (1.30, 0.07, 1.7, "#b45a46", "#de8d68"),
        (1.50, 0.09, 1.4, "#9a4639", "#cf7a58"),
        (1.74, 0.10, 1.2, "#7e3530", "#bd6648"),
        (1.98, 0.12, 1.0, "#5c2427", "#a35238"),
    ]
    for i, (base, amp, freq, dark, lit) in enumerate(layers):
        n = fbm(3, 2, 0.4, seed=50 + i)
        crest = base + amp * np.sin(u * np.pi * freq + i * 1.7) * 0.6 + (n - 0.5) * amp
        fill = smooth(crest, crest + 0.003, v)
        # Lit face on the sun side of each crest, shade on the far side
        slope = np.gradient(crest, axis=1) * W
        side = smooth(-0.6, 0.6, -slope)
        depth = smooth(0.0, 0.35, v - crest)
        col = mix(ramp(np.clip(side, 0, 1), [(0, dark), (1, lit)]), hexc(dark), depth * 0.6)
        img = mix(img, col, fill)
    haze = smooth(0.9, 1.4, v) * (1 - smooth(1.4, 2.1, v)) * 0.15
    img = screen(img, hexc("#ffd2a8") * haze[..., None])
    return vignette(img, 0.18)


def lagoon():
    u, v = grid()
    vh = H / W
    deep = ramp(u * 0.5 + v / vh * 0.6, [(0, "#0d6f8f"), (0.5, "#13a8b8"), (1, "#5fe0d0")])
    warp1 = fbm(4, 3, 0.5, seed=61)
    warp2 = fbm(4, 3, 0.5, seed=62)
    caustic = np.zeros((H, W), np.float32)
    for i, f in enumerate((14, 22)):
        n1 = fbm(3, f // 2, 0.5, seed=66 + i)
        n2 = fbm(3, f // 2, 0.5, seed=68 + i)
        cell = np.abs(np.sin((u * f + warp1 * 3 + n1 * 2.2)) * np.sin((v * f + warp2 * 3 + n2 * 2.2)))
        caustic += smooth(0.22, 0.0, cell) * (0.65 if i == 0 else 0.35)
    caustic = blur(caustic, 1.2)
    img = deep + (caustic * 0.38)[..., None] * hexc("#e8fffb")
    shore = 1.62 + 0.18 * np.sin(u * 2.6 + 0.8) + (fbm(4, 2, 0.5, seed=63) - 0.5) * 0.12
    sandmask = smooth(shore - 0.01, shore + 0.02, v + (1 - u) * 0.35)
    sand = ramp(fbm(5, 8, 0.6, seed=64), [(0, "#e9d3a6"), (1, "#f8ead0")])
    shallow = smooth(shore - 0.22, shore, v + (1 - u) * 0.35)
    img = mix(img, img + hexc("#9ff5e8") * 0.25, shallow)
    foam_d = np.abs(v + (1 - u) * 0.35 - shore)
    foam = np.exp(-(foam_d / 0.012) ** 2) * (0.6 + 0.4 * fbm(4, 12, 0.5, seed=65))
    img = mix(img, sand, sandmask)
    img = img + (foam * 0.75)[..., None]
    return vignette(np.clip(img, 0, 1), 0.15)


def _shade(h, k, light=(-0.45, -0.65, 0.6), shininess=60):
    gy, gx = np.gradient(h)
    nx, ny, nz = -gx * k, -gy * k, np.ones_like(h)
    n = np.sqrt(nx ** 2 + ny ** 2 + 1)
    lx, ly, lz = light
    diff = np.clip((nx * lx + ny * ly + nz * lz) / n, 0, 1)
    hx, hy, hz = lx, ly, lz + 1
    hn = np.sqrt(hx ** 2 + hy ** 2 + hz ** 2)
    spec = np.clip((nx * hx + ny * hy + nz * hz) / (n * hn), 0, 1) ** shininess
    return diff, spec, nx / n, ny / n


def silk():
    u, v = grid()
    vh = H / W
    warp = fbm(3, 1, 0.5, seed=71)
    a = 0.95
    s1 = u * np.cos(a) + v * np.sin(a) + (warp - 0.5) * 0.55
    s2 = u * np.cos(a + 0.35) + v * np.sin(a + 0.35) + (warp - 0.5) * 0.3
    h = np.sin(s1 * 11) * 0.55 + np.sin(s2 * 6.5 + 1.3) * 0.45 + np.sin(s1 * 23 + warp * 4) * 0.08
    h = blur(h, 2.5)
    diff, spec, _, _ = _shade(h, 70, shininess=24)
    col = ramp(diff, [(0, "#a8808a"), (0.45, "#dfbcbd"), (0.8, "#f4dcd6"), (1, "#fff6f1")])
    img = col + (spec * 0.45)[..., None]
    img = mix(img, img * hexc("#ffe7da"), smooth(0.0, vh, v) * 0.3)
    return vignette(np.clip(img, 0, 1), 0.15)


def flow():
    u, v = grid()
    vh = H / W
    img = ramp(v / vh, [(0, "#0b0a1a"), (1, "#120d22")])
    ribbons = [
        (0.55, 0.16, 0.20, 2.6, 0.4, ("#3b2bff", "#7a3dff")),
        (0.82, 0.14, 0.17, 2.2, 1.9, ("#7a3dff", "#ff3d9a")),
        (1.08, 0.15, 0.19, 2.9, 3.1, ("#ff3d9a", "#ff7a3d")),
        (1.36, 0.13, 0.17, 2.4, 4.4, ("#ff7a3d", "#ffc23d")),
        (1.62, 0.14, 0.18, 2.7, 5.6, ("#22c4ff", "#3b6bff")),
    ]
    for base, amp, thick, freq, phase, (c0, c1) in ribbons:
        center = base + amp * np.sin(u * freq + phase) - (u - 0.5) * 0.28
        d = v - center
        mask = 1 - smooth(thick * 0.5 - 0.004, thick * 0.5, np.abs(d))
        shadow = blur(1 - smooth(thick * 0.5 - 0.01, thick * 0.5 + 0.05, np.abs(d - 0.03)), 14)
        img = img * (1 - 0.55 * shadow[..., None])
        across = np.clip(d / thick + 0.5, 0, 1)
        col = ramp(np.clip(u * 0.8 + across * 0.2, 0, 1), [(0, c0), (1, c1)])
        col = col * (0.62 + 0.55 * (1 - across))[..., None]
        top = np.exp(-((d + thick * 0.5 - 0.006) / 0.006) ** 2)
        col = col + (top * 0.35)[..., None]
        img = mix(img, col, mask)
    return vignette(np.clip(img, 0, 1), 0.25)


def _map_crop(style, cx, cy):
    """Game point (cx, cy) centred crop of the zoom 5 map tiles, one image px per tile px."""
    z, tile = 5, 256
    px = (cx + 4140) / 9000 * 4096
    py = (8400 - cy) / 13500 * 6144
    left, top = int(px - W / 2), int(py - H / 2)
    canvas = Image.new("RGB", (W, H), "#0B1830")
    for tx in range(left // tile, (left + W) // tile + 1):
        for ty in range(top // tile, (top + H) // tile + 1):
            path = os.path.join(TILES, style, str(z), str(tx), f"{ty}.webp")
            if os.path.exists(path):
                canvas.paste(Image.open(path).convert("RGB"), (tx * tile - left, ty * tile - top))
    return np.asarray(canvas, np.float32) / 255


def lossantos():
    u, v = grid()
    vh = H / W
    m = _map_crop("night", -300, -1350)
    lum = m @ np.array([0.3, 0.55, 0.15], np.float32)
    lum = (lum - lum.min()) / (lum.max() - lum.min())
    roads = smooth(0.45, 0.85, lum)
    duo = ramp(lum, [(0, "#05060f"), (0.35, "#0d1630"), (0.7, "#2a3d8f"), (1, "#7fe9ff")])
    neon = ramp(u * 0.5 + v / vh * 0.5, [(0, "#ff4fd8"), (0.5, "#7a5cff"), (1, "#22e4ff")])
    glow = blur(roads, 6)
    img = duo * 0.75 + neon * (roads * 0.55 + glow * 0.6)[..., None]
    img = img * (1 - 0.55 * (1 - smooth(0.0, 0.75, v)))[..., None]
    img = img * (1 - 0.45 * smooth(vh - 0.7, vh, v))[..., None]
    return vignette(np.clip(img, 0, 1), 0.35)
