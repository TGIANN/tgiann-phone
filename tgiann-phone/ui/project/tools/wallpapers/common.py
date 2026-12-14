"""Shared helpers for the procedural phone wallpapers (float RGB in 0..1, H x W x 3)."""
import numpy as np
from PIL import Image
from scipy import ndimage

W, H = 1080, 2340
RNG = np.random.default_rng(7)


def grid():
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    return x / W, y / W  # same unit on both axes: u 0..1, v 0..H/W


def hexc(h):
    h = h.lstrip("#")
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)


def smooth(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def mix(a, b, t):
    t = t[..., None] if np.ndim(t) == 2 else t
    return a * (1 - t) + b * t


def ramp(t, stops):
    """Colour ramp: stops = [(pos, '#hex'), ...] over t (2D)."""
    t = np.clip(t, 0, 1)
    out = np.zeros(t.shape + (3,), np.float32)
    for (p0, c0), (p1, c1) in zip(stops[:-1], stops[1:]):
        m = (t >= p0) & (t <= p1)
        k = ((t - p0) / max(p1 - p0, 1e-6))[m]
        k = k * k * (3 - 2 * k)
        out[m] = hexc(c0) * (1 - k[:, None]) + hexc(c1) * k[:, None]
    return out


def fbm(octaves=5, base=6, gain=0.5, seed=0, stretch=(1.0, 1.0)):
    """Smooth fractal noise in 0..1 (cubic-upsampled random grids)."""
    rng = np.random.default_rng(seed)
    total = np.zeros((H, W), np.float32)
    amp, norm = 1.0, 0.0
    for o in range(octaves):
        cells = base * 2 ** o
        gw = max(2, int(cells * stretch[0]))
        gh = max(2, int(cells * H / W * stretch[1]))
        g = rng.random((gh + 3, gw + 3)).astype(np.float32)
        up = ndimage.zoom(g, (H / gh, W / gw), order=3)
        total += amp * up[:H, :W]
        norm += amp
        amp *= gain
    total /= norm
    return (total - total.min()) / (total.max() - total.min() + 1e-6)


def blur(img, s):
    if img.ndim == 2:
        return ndimage.gaussian_filter(img, s)
    return np.stack([ndimage.gaussian_filter(img[..., c], s) for c in range(3)], -1)


def screen(a, b):
    return 1 - (1 - a) * (1 - b)


def vignette(img, strength=0.35, top=0.0):
    u, v = grid()
    d = np.sqrt((u - 0.5) ** 2 + ((v - H / W / 2) / (H / W)) ** 2 * 1.6)
    k = 1 - strength * smooth(0.25, 0.85, d)
    if top:
        k *= 1 - top * (1 - smooth(0.0, 0.55, v))
    return img * k[..., None]


def stars(count, seed=1, big=0.04):
    rng = np.random.default_rng(seed)
    layer = np.zeros((H, W), np.float32)
    ys = rng.integers(0, H, count)
    xs = rng.integers(0, W, count)
    b = rng.random(count) ** 3
    layer[ys, xs] = b
    out = blur(layer, 0.7) * 6
    glow = np.zeros((H, W), np.float32)
    sel = rng.random(count) < big
    glow[ys[sel], xs[sel]] = 1
    out += blur(glow, 3.5) * 40
    return np.clip(out, 0, 1)


def save(img, path, grain=0.012, seed=3):
    rng = np.random.default_rng(seed)
    img = img + (rng.random(img.shape[:2], dtype=np.float32)[..., None] - 0.5) * grain
    arr = (np.clip(img, 0, 1) ** (1 / 1.0) * 255 + 0.5).astype(np.uint8)
    Image.fromarray(arr, "RGB").save(path, "WEBP", quality=88, method=6)
