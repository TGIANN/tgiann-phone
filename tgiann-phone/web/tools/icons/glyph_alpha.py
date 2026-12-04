import os

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

from sources import SHEETS, SRC_DIR

FIT_SIZE = 320
ALPHA_CUT = 64


def load_alpha(name):
    return np.asarray(Image.open(os.path.join(SRC_DIR, SHEETS[name])).convert("RGBA"))[..., 3]


def split_cells(alpha, grid):
    """Per app: the sheet alpha restricted to the components whose box center falls in the app's cell."""
    rows, cols = len(grid), len(grid[0])
    h, w = alpha.shape
    lab, n = ndi.label(alpha > ALPHA_CUT)
    owner = np.zeros(n + 1, dtype=np.int32) - 1
    for i, box in enumerate(ndi.find_objects(lab), start=1):
        cy = (box[0].start + box[0].stop) / 2
        cx = (box[1].start + box[1].stop) / 2
        owner[i] = int(cy // (h / rows)) * cols + int(cx // (w / cols))
    grow = ndi.grey_dilation(lab, size=(5, 5))
    near = np.where(lab > 0, lab, grow)
    out = {}
    for r, row in enumerate(grid):
        for c, app in enumerate(row):
            keep = np.isin(near, np.nonzero(owner == r * cols + c)[0])
            a = np.where(keep, alpha, 0)
            ys, xs = np.nonzero(a > ALPHA_CUT)
            pad = 6
            y0, y1 = max(0, ys.min() - pad), min(h, ys.max() + pad + 1)
            x0, x1 = max(0, xs.min() - pad), min(w, xs.max() + pad + 1)
            out[app] = a[y0:y1, x0:x1]
    return out


def render(alpha, s, tx, ty, size):
    """Glyph alpha placed in a size x size tile frame: frame = s * glyph + (tx, ty), s in frame px per glyph px."""
    img = Image.fromarray(alpha)
    inv = (1 / s, 0, -tx / s, 0, 1 / s, -ty / s)
    return np.asarray(img.transform((size, size), Image.AFFINE, inv, resample=Image.BICUBIC)) >= 128


def iou(a, b):
    return float((a & b).sum() / max(1, (a | b).sum()))


def bbox(mask):
    ys, xs = np.nonzero(mask)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def fit_frame(alpha, target):
    """Similarity placement (scale + offset) of the glyph that best overlaps `target` (a tile-frame mask).
    Returns the placement normalised to a 0..1 frame."""
    size = FIT_SIZE
    t = np.asarray(Image.fromarray((target * 255).astype(np.uint8)).resize((size, size), Image.BOX)) >= 128
    gx0, gy0, gx1, gy1 = bbox(alpha > 127)
    tx0, ty0, tx1, ty1 = bbox(t)
    s = np.sqrt(((tx1 - tx0) * (ty1 - ty0)) / ((gx1 - gx0) * (gy1 - gy0)))
    tx = (tx0 + tx1) / 2 - s * (gx0 + gx1) / 2
    ty = (ty0 + ty1) / 2 - s * (gy0 + gy1) / 2
    best = iou(render(alpha, s, tx, ty, size), t)
    for step in (4.0, 2.0, 1.0, 0.5, 0.25):
        improved = True
        while improved:
            improved = False
            k = 1 + step / 200
            cx, cy = size / 2, size / 2
            trials = [
                (s, tx + step, ty), (s, tx - step, ty), (s, tx, ty + step), (s, tx, ty - step),
                (s * k, cx - (cx - tx) * k, cy - (cy - ty) * k), (s / k, cx - (cx - tx) / k, cy - (cy - ty) / k),
            ]
            for cand in trials:
                score = iou(render(alpha, *cand, size), t)
                if score > best + 1e-5:
                    best, (s, tx, ty), improved = score, cand, True
    return {"s": s / size, "tx": tx / size, "ty": ty / size, "iou": best}


def place(alpha, frame, size):
    return render(alpha, frame["s"] * size, frame["tx"] * size, frame["ty"] * size, size)
