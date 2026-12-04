"""Dark and vivid wallpapers: aurora, nebula, graphite, bloom, prism."""
import numpy as np
from common import H, W, grid, hexc, smooth, mix, ramp, fbm, blur, screen, vignette, stars


def aurora():
    u, v = grid()
    vh = H / W
    sky = ramp(v / vh, [(0, "#02040c"), (0.45, "#061328"), (0.8, "#0b1f3a"), (1, "#0d2440")])
    curtain = fbm(4, 10, 0.55, seed=11, stretch=(1.0, 0.12))
    wob = fbm(3, 2, 0.5, seed=12)
    light = np.zeros_like(sky)
    bands = [(0.62, 0.20, 0.11, ("#00ffa3", "#00c2ff", "#7a5cff")), (0.95, 0.16, 0.08, ("#3dffb5", "#2fd3ff", "#b05cff")), (0.40, 0.10, 0.05, ("#12e0a0", "#4aa8ff", "#9b6bff"))]
    for base, amp, width, cols in bands:
        y0 = base + (u - 0.5) * 0.32 + amp * np.sin(u * 4.4 + base * 7) * 0.6 + (wob - 0.5) * amp
        d = v - y0
        # Sharp lower hem, long soft rays upwards like a real curtain
        body = np.where(d > 0, np.exp(-(d / (width * 0.35)) ** 2), np.exp(-(d / (width * 2.4)) ** 2))
        rays = 0.35 + 0.65 * curtain ** 1.6
        k = body * rays
        tint = ramp(np.clip(-d / (width * 2.4) + 0.15, 0, 1), [(0, cols[0]), (0.55, cols[1]), (1, cols[2])])
        light += tint * k[..., None] * 0.85
    glow = blur(light, 18) * 0.6
    img = screen(sky, np.clip(light + glow, 0, 1))
    img = screen(img, stars(1400, seed=4)[..., None] * 0.85 * (1 - smooth(0.6, 1.4, v))[..., None])
    ridge = 1.86 + 0.05 * np.sin(u * 3.1) + 0.06 * (fbm(5, 3, 0.55, seed=13) - 0.5)
    hills = smooth(ridge, ridge + 0.004, v)
    img = mix(img, ramp(v / vh, [(0, "#04080f"), (1, "#010204")]), hills)
    return vignette(img, 0.3)


def nebula():
    u, v = grid()
    vh = H / W
    n1 = fbm(6, 3, 0.55, seed=21)
    n2 = fbm(6, 4, 0.5, seed=22)
    warp = fbm(5, 2, 0.5, seed=23)
    cloud = smooth(0.35, 0.85, n1 * 0.6 + warp * 0.4)
    dust = smooth(0.45, 0.9, n2)
    base = ramp(v / vh, [(0, "#05030d"), (1, "#090512")])
    magenta = ramp(n2, [(0, "#2a0a4a"), (0.5, "#a3237a"), (1, "#ff7a9c")])
    cyan = ramp(n1, [(0, "#06213f"), (0.6, "#1576b8"), (1, "#7fe7ff")])
    neb = mix(magenta, cyan, smooth(0.3, 0.7, warp))
    img = base + neb * (cloud * 0.9)[..., None]
    img = img * (1 - 0.55 * dust[..., None] * smooth(0.4, 0.8, n1)[..., None])
    core = np.exp(-(((u - 0.62) / 0.35) ** 2 + ((v - 0.95) / 0.55) ** 2))
    img = screen(img, (hexc("#ffb3d9") * 0.55) * core[..., None] * cloud[..., None])
    img = screen(img, stars(2600, seed=24, big=0.03)[..., None])
    return vignette(img, 0.4)


def graphite():
    u, v = grid()
    vh = H / W
    h = fbm(3, 2, 0.45, seed=31) * 0.75 + fbm(2, 1, 0.5, seed=32) * 0.25
    levels = 22
    f = h * levels
    dist = np.abs(f - np.round(f))
    px = 1.0 / (np.hypot(*np.gradient(f)) + 1e-6)
    line = 1 - smooth(0.0, 1.3, dist * px)
    major = (np.round(f) % 5 == 0).astype(np.float32)
    base = ramp(v / vh, [(0, "#0b0d10"), (1, "#15181d")])
    tint = ramp(u * 0.6 + v / vh * 0.4, [(0, "#8aa4ff"), (0.5, "#9fe6ff"), (1, "#d6c2ff")])
    a = line * (0.30 + 0.45 * major)
    glow = hexc("#5b6cff") * np.exp(-(((u - 0.1) / 0.6) ** 2 + ((v - 0.3) / 0.7) ** 2))[..., None] * 0.22
    glow += hexc("#2fd8c4") * np.exp(-(((u - 0.95) / 0.6) ** 2 + ((v - 1.9) / 0.8) ** 2))[..., None] * 0.18
    img = base + glow + tint * a[..., None] * (0.55 + 0.45 * smooth(0.0, 1.0, h))[..., None]
    img = img + ((h - 0.5) * 0.06)[..., None]
    return vignette(img, 0.35)


def bloom():
    u, v = grid()
    vh = H / W
    img = ramp(v / vh, [(0, "#07060c"), (1, "#0e0a16")])
    cx, cy = 0.5, 1.12
    cols = ["#ff2d75", "#ff6a3d", "#ffb02e", "#ffe14d", "#6dffb0", "#2ed3ff", "#3d7bff", "#8a4dff", "#d43dff"]
    petals = 18
    for i in range(petals):
        a = i / petals * np.pi * 2
        ca, sa = np.cos(a), np.sin(a)
        dx, dy = u - cx, v - cy
        px = dx * ca + dy * sa - 0.28
        py = -dx * sa + dy * ca
        e = (px / 0.30) ** 2 + (py / 0.105) ** 2
        mask = 1 - smooth(0.82, 1.0, e)
        edge = smooth(0.55, 1.0, e) * mask
        c = hexc(cols[i % len(cols)])
        petal = c * (0.30 * mask + 0.55 * edge)[..., None]
        img = screen(img, petal)
    r = np.hypot(u - cx, v - cy)
    img = screen(img, hexc("#ffffff") * (np.exp(-(r / 0.06) ** 2) * 0.9)[..., None])
    img = img + blur(img, 30) * 0.35
    return vignette(np.clip(img, 0, 1), 0.25)


def _rounded_rect(u, v, cx, cy, w, h, r, angle):
    ca, sa = np.cos(angle), np.sin(angle)
    x = (u - cx) * ca + (v - cy) * sa
    y = -(u - cx) * sa + (v - cy) * ca
    qx = np.abs(x) - (w / 2 - r)
    qy = np.abs(y) - (h / 2 - r)
    outside = np.hypot(np.maximum(qx, 0), np.maximum(qy, 0))
    inside = np.minimum(np.maximum(qx, qy), 0)
    return outside + inside - r, x, y


def prism():
    u, v = grid()
    vh = H / W
    bgt = u * 0.35 + v / vh * 0.65 + (fbm(3, 2, 0.5, seed=41) - 0.5) * 0.25
    img = ramp(bgt, [(0, "#0a1aff"), (0.35, "#5b2bff"), (0.65, "#ff3fa4"), (1, "#ff9a3d")])
    slabs = [(0.30, 0.62, 0.95, 0.42, -0.42), (0.72, 1.10, 0.95, 0.40, -0.42), (0.36, 1.58, 0.95, 0.42, -0.42), (0.80, 2.02, 0.80, 0.36, -0.42)]
    for i, (cx, cy, w, h, ang) in enumerate(slabs):
        d, x, y = _rounded_rect(u, v, cx, cy, w, h, 0.09, ang)
        shadow = 1 - smooth(-0.02, 0.09, d + 0.02)
        img = img * (1 - 0.28 * shadow[..., None])
        inside = 1 - smooth(-0.002, 0.002, d)
        # Glass: lightened, hue shifted along the slab, a bright rim on top and a soft lower edge
        shift = ramp(np.clip(x / w + 0.5, 0, 1), [(0, "#7fd0ff"), (0.5, "#ffffff"), (1, "#ffb3e6")])
        glass = mix(img, screen(img, shift * 0.45), 0.85)
        rim = np.exp(-((d + 0.004) / 0.003) ** 2) * smooth(-0.2, 0.2, -y)
        glass = glass + (rim * 0.55)[..., None]
        img = mix(img, glass, inside)
    img = img + blur(img, 40) * 0.12
    return vignette(np.clip(img, 0, 1), 0.2)
