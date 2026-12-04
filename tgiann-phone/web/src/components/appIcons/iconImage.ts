import { useSyncExternalStore } from "react";

/**
 * Image icons are recolored once on a small canvas (monochrome ramps for the Tinted and Clear
 * looks, the mean color for the launch splash) so no CSS filter runs on the home grid or the
 * animated splash. Images served without CORS cannot be read back: `readable` stays false.
 */

const SIZE = 96;
const MAX_VARIANTS = 200;

interface Source {
  state: "loading" | "ready" | "unreadable";
  lum?: Float32Array;
  alpha?: Uint8ClampedArray;
  mean?: string;
}

const sources = new Map<string, Source>();
const variants = new Map<string, string>();
const listeners = new Set<() => void>();
let version = 0;

function notify() {
  version++;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const getVersion = () => version;

function read(img: HTMLImageElement, src: Source) {
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("no 2d context");
  ctx.drawImage(img, 0, 0, SIZE, SIZE);
  const data = ctx.getImageData(0, 0, SIZE, SIZE).data;
  const lum = new Float32Array(SIZE * SIZE);
  const alpha = new Uint8ClampedArray(SIZE * SIZE);
  let r = 0;
  let g = 0;
  let b = 0;
  let w = 0;
  for (let i = 0; i < lum.length; i++) {
    const a = data[i * 4 + 3];
    lum[i] = (0.2126 * data[i * 4] + 0.7152 * data[i * 4 + 1] + 0.0722 * data[i * 4 + 2]) / 255;
    alpha[i] = a;
    r += data[i * 4] * a;
    g += data[i * 4 + 1] * a;
    b += data[i * 4 + 2] * a;
    w += a;
  }
  src.lum = lum;
  src.alpha = alpha;
  src.mean = w > 0 ? `rgb(${Math.round(r / w)}, ${Math.round(g / w)}, ${Math.round(b / w)})` : undefined;
  src.state = "ready";
}

function load(url: string): Source {
  let src = sources.get(url);
  if (src) return src;
  const created: Source = { state: "loading" };
  sources.set(url, created);
  src = created;
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.decoding = "async";
  img.onload = () => {
    try {
      read(img, created);
    } catch {
      created.state = "unreadable";
    }
    notify();
  };
  img.onerror = () => {
    created.state = "unreadable";
    notify();
  };
  img.src = url;
  return src;
}

const hex = (h: string): [number, number, number] => {
  const n = parseInt(h.replace("#", "").slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/** The image as a luminance ramp from `lo` (shadows) to `hi` (highlights), alpha kept. */
function ramp(url: string, src: Source, lo: string, hi: string): string | undefined {
  const key = `${url}|${lo}|${hi}`;
  const cached = variants.get(key);
  if (cached) return cached;
  if (!src.lum || !src.alpha) return undefined;
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) return undefined;
  const out = ctx.createImageData(SIZE, SIZE);
  const [lr, lg, lb] = hex(lo);
  const [hr, hg, hb] = hex(hi);
  for (let i = 0; i < src.lum.length; i++) {
    const t = src.lum[i];
    out.data[i * 4] = lr + (hr - lr) * t;
    out.data[i * 4 + 1] = lg + (hg - lg) * t;
    out.data[i * 4 + 2] = lb + (hb - lb) * t;
    out.data[i * 4 + 3] = src.alpha[i];
  }
  ctx.putImageData(out, 0, 0);
  const url2 = canvas.toDataURL("image/png");
  if (variants.size >= MAX_VARIANTS) variants.clear();
  variants.set(key, url2);
  return url2;
}

export interface IconImage {
  /** Recolored copy (data url) when a ramp was asked for and the image is readable. */
  ramped?: string;
  /** Mean color of the opaque pixels. */
  mean?: string;
  /** False while loading or when the host sends no CORS headers. */
  readable: boolean;
  /** Reading finished (either way). */
  settled: boolean;
}

/** Recolored copy and mean color of an icon image; `lo`/`hi` hex colors pick the ramp. */
export function useIconImage(url: string | undefined, lo?: string, hi?: string): IconImage {
  return snapshot(useSyncExternalStore(subscribe, getVersion), url, lo, hi);
}

/** `_version` keys memoized callers to the cache state. */
function snapshot(_version: number, url: string | undefined, lo?: string, hi?: string): IconImage {
  if (!url) return { readable: false, settled: true };
  const src = load(url);
  if (src.state !== "ready") return { readable: false, settled: src.state === "unreadable" };
  return { ramped: lo && hi ? ramp(url, src, lo, hi) : undefined, mean: src.mean, readable: true, settled: true };
}
