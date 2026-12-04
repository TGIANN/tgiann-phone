import { canvas2d, loadWallpaperImage } from "@/lib/wallpaperImage";

/** Content color to draw ON the wallpaper: "light" = white text, "dark" = black text. */
export type ContentTone = "light" | "dark";

export interface WallpaperTone {
  /** Status bar strip (top ~10% of the wallpaper). */
  top: ContentTone;
  /** Home grid area: app labels, page dots. */
  body: ContentTone;
}

export const DEFAULT_TONE: WallpaperTone = { top: "light", body: "light" };

const SAMPLE_W = 24;
const SAMPLE_H = 52;
const pending = new Map<string, Promise<WallpaperTone>>();

/** Root-mean-square color of a band of sample rows (same weighting as a "sqrt" average). */
function bandColor(data: Uint8ClampedArray, fromRow: number, toRow: number): number[] {
  const sum = [0, 0, 0];
  let n = 0;
  for (let i = fromRow * SAMPLE_W * 4; i < toRow * SAMPLE_W * 4; i += 4) {
    sum[0] += data[i] * data[i];
    sum[1] += data[i + 1] * data[i + 1];
    sum[2] += data[i + 2] * data[i + 2];
    n++;
  }
  return sum.map((v) => Math.sqrt(v / Math.max(1, n)));
}

/** Perceived luminance (0-255) → which content color stays readable. */
function toneOf(rgb: number[], threshold: number): ContentTone {
  const [r, g, b] = rgb;
  const luma = (r * 299 + g * 587 + b * 114) / 1000;
  return luma > threshold ? "dark" : "light";
}

function sampleTone(img: HTMLImageElement): WallpaperTone {
  const made = canvas2d(SAMPLE_W, SAMPLE_H, true);
  if (!made) return DEFAULT_TONE;
  const ctx = made[1];
  ctx.drawImage(img, 0, 0, SAMPLE_W, SAMPLE_H);
  const data = ctx.getImageData(0, 0, SAMPLE_W, SAMPLE_H).data;
  const top = bandColor(data, 0, Math.max(1, Math.round(SAMPLE_H * 0.1)));
  const body = bandColor(data, Math.round(SAMPLE_H * 0.15), Math.round(SAMPLE_H * 0.85));
  return { top: toneOf(top, 150), body: toneOf(body, 165) };
}

/**
 * adaptive tone: samples the wallpaper's status bar strip and its
 * grid body separately from a tiny downscaled copy. The body threshold is
 * higher because the wallpaper renders under a bottom darkening gradient.
 */
export function analyzeWallpaperTone(src: string): Promise<WallpaperTone> {
  const hit = pending.get(src);
  if (hit) return hit;
  const p = loadWallpaperImage(src).then(sampleTone);
  pending.set(src, p);
  p.catch(() => pending.delete(src));
  return p;
}
