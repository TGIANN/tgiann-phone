import { SCREEN_H, SCREEN_W } from "@/lib/homeGeometry";
import { SCREEN_BLEED } from "@/components/pulseGeometry";

/** The wallpaper box (the Screen container, bleed included) in screen units. */
export const WALL_W = SCREEN_W + 2 * SCREEN_BLEED;
export const WALL_H = SCREEN_H + 2 * SCREEN_BLEED;

const KEEP = 2;
const images = new Map<string, Promise<HTMLImageElement>>();

function load(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = () => img.decode().then(() => resolve(img), () => resolve(img));
    img.onerror = reject;
    img.src = src;
  });
}

/** Decoded, CORS-clean copy of a wallpaper image, shared by the tone and glass passes. */
export function loadWallpaperImage(src: string): Promise<HTMLImageElement> {
  const hit = images.get(src);
  if (hit) return hit;
  const p = load(src);
  images.set(src, p);
  p.catch(() => images.delete(src));
  while (images.size > KEEP) images.delete(images.keys().next().value as string);
  return p;
}

export function canvas2d(w: number, h: number, readBack = false): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d", readBack ? { willReadFrequently: true } : undefined);
  if (!ctx) return null;
  ctx.imageSmoothingQuality = "medium";
  return [c, ctx];
}
