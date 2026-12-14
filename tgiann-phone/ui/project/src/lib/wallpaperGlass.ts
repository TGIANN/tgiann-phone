import type { CSSProperties } from "react";
import { whenIdle } from "@/lib/idle";
import { SCREEN_BLEED } from "@/components/pulseGeometry";
import { WALL_H, WALL_W, canvas2d, loadWallpaperImage } from "@/lib/wallpaperImage";

/** Blur of the pre-rendered glass copy, screen units (matches the dock / pill backdrop-blur). */
export const GLASS_BLUR = 24;

const PX_PER_U = 1 / 3;
const REVOKE_DELAY = 2000;
const WALL_SIZE = `calc(var(--u) * ${WALL_W}) calc(var(--u) * ${WALL_H})`;

interface GlassState {
  src: string | null;
  url: string | null;
}

let state: GlassState = { src: null, url: null };
let pendingSrc: string | null = null;
let cancelPending: (() => void) | null = null;
const listeners = new Set<() => void>();

export function subscribeWallpaperGlass(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getWallpaperGlass(): GlassState {
  return state;
}

function toBlob(c: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      c.toBlob(resolve, "image/webp", 0.9);
    } catch {
      resolve(null);
    }
  });
}

/** Cover-fit, edge-clamped, blurred copy of the wallpaper box at a third of its unit size. */
async function renderGlass(img: HTMLImageElement): Promise<string | null> {
  const w = Math.round(WALL_W * PX_PER_U);
  const h = Math.round(WALL_H * PX_PER_U);
  const sigma = GLASS_BLUR * PX_PER_U;
  const pad = Math.ceil(sigma * 3);
  const sharp = canvas2d(w, h);
  const padded = canvas2d(w + 2 * pad, h + 2 * pad);
  const out = canvas2d(w, h);
  if (!sharp || !padded || !out) return null;
  const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * s;
  const dh = img.naturalHeight * s;
  sharp[1].drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
  const [a] = sharp;
  const p = padded[1];
  p.drawImage(a, pad, pad);
  p.drawImage(a, 0, 0, 1, h, 0, pad, pad, h);
  p.drawImage(a, w - 1, 0, 1, h, pad + w, pad, pad, h);
  p.drawImage(a, 0, 0, w, 1, pad, 0, w, pad);
  p.drawImage(a, 0, h - 1, w, 1, pad, pad + h, w, pad);
  p.drawImage(a, 0, 0, 1, 1, 0, 0, pad, pad);
  p.drawImage(a, w - 1, 0, 1, 1, pad + w, 0, pad, pad);
  p.drawImage(a, 0, h - 1, 1, 1, 0, pad + h, pad, pad);
  p.drawImage(a, w - 1, h - 1, 1, 1, pad + w, pad + h, pad, pad);
  out[1].filter = `blur(${sigma}px)`;
  out[1].drawImage(padded[0], -pad, -pad);
  const blob = await toBlob(out[0]);
  return blob ? URL.createObjectURL(blob) : null;
}

function publish(next: GlassState) {
  const old = state.url;
  state = next;
  if (old && old !== next.url) window.setTimeout(() => URL.revokeObjectURL(old), REVOKE_DELAY);
  listeners.forEach((fn) => fn());
}

/** Renders the glass copy of an image wallpaper in idle time, once per wallpaper change. */
export function prepareWallpaperGlass(src: string) {
  if (state.src === src || pendingSrc === src) return;
  cancelPending?.();
  pendingSrc = src;
  let cancelled = false;
  let cancelIdle = whenIdle(() => {
    loadWallpaperImage(src)
      .then((img) => {
        if (cancelled) return;
        cancelIdle = whenIdle(() => {
          renderGlass(img)
            .catch(() => null)
            .then((url) => {
              if (cancelled || pendingSrc !== src) {
                if (url) URL.revokeObjectURL(url);
                return;
              }
              pendingSrc = null;
              publish({ src, url });
            });
        });
      })
      .catch(() => {
        if (cancelled) return;
        pendingSrc = null;
        publish({ src, url: null });
      });
  });
  cancelPending = () => {
    cancelled = true;
    cancelIdle();
  };
}

/** Wallpaper-box offset of a home-canvas point, as a background-position. */
export function homeGlassPos(x: number, y: number): string {
  return `calc(var(--u) * ${-(x + SCREEN_BLEED)}) calc(var(--u) * ${-(y + SCREEN_BLEED)})`;
}

/** Wallpaper-box offset of a point in the Screen box (lock screen coordinates), as a background-position. */
export function boxGlassPos(x: number, y: number): string {
  return `calc(var(--u) * ${-x}) calc(var(--u) * ${-y})`;
}

/**
 * Fake glass fill: `tint` over the pre-blurred wallpaper, aligned so the
 * surface shows the patch of wallpaper it covers. Without glass layers the
 * surface falls back to the opaque `fallback` tint.
 */
export function glassFill(layers: string[] | null, tint: string, fallback: string, pos: string): CSSProperties {
  if (!layers) {
    return { backgroundColor: fallback, backgroundImage: undefined, backgroundSize: undefined, backgroundPosition: undefined, backgroundRepeat: undefined };
  }
  return {
    backgroundColor: undefined,
    backgroundImage: [`linear-gradient(${tint}, ${tint})`, ...layers].join(", "),
    backgroundSize: ["100% 100%", ...layers.map(() => WALL_SIZE)].join(", "),
    backgroundPosition: ["0 0", ...layers.map(() => pos)].join(", "),
    backgroundRepeat: "no-repeat",
  };
}
