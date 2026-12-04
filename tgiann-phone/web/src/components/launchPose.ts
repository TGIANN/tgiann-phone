import type { ScreenRect } from "@/lib/homeIconRects";

export const SCREEN_W = 390;
export const SCREEN_H = 844;
const SCREEN_R = 48.95;
const ICON_RADIUS_RATIO = 13.5 / 60;

/** Window geometry in screen units: offset of its center, scale, top/bottom clip inset (unscaled) and on-screen corner radius. */
export interface Pose {
  x: number;
  y: number;
  scale: number;
  inset: number;
  radius: number;
  opacity: number;
}

export const FULL: Pose = {
  x: 0,
  y: 0,
  scale: 1,
  inset: 0,
  radius: SCREEN_R,
  opacity: 1,
};
export const FADED: Pose = { ...FULL, opacity: 0 };

export function usableRect(rect: ScreenRect | null): ScreenRect | null {
  return rect &&
    rect.w > 0 &&
    rect.h > 0 &&
    Number.isFinite(rect.x) &&
    Number.isFinite(rect.y)
    ? rect
    : null;
}

export function centerRect(size: number): ScreenRect {
  return {
    x: (SCREEN_W - size) / 2,
    y: (SCREEN_H - size) / 2,
    w: size,
    h: size,
  };
}

export function iconPose(rect: ScreenRect, opacity = 1): Pose {
  const s = rect.w / SCREEN_W;
  return {
    x: rect.x + rect.w / 2 - SCREEN_W / 2,
    y: rect.y + rect.h / 2 - SCREEN_H / 2,
    scale: s,
    inset: Math.max(0, (SCREEN_H - rect.h / s) / 2),
    radius: rect.w * ICON_RADIUS_RATIO,
    opacity,
  };
}

/** The splash fill is a 390u square: stretched to the visible window height (plus a seam guard). */
export function splashStretch(inset: number): number {
  return (SCREEN_H - 2 * Math.max(0, inset) + 2) / SCREEN_W;
}

/**
 * Glyph counter-scale: on screen it starts at the icon size (the icon's own glyph) and grows
 * linearly with the window scale to `end` units, so it stays a centered logo instead of zooming 6x.
 */
export function splashGlyphScale([s, from]: number[], end: number): number {
  const start = from * SCREEN_W;
  const p = from >= 1 ? 1 : Math.min(1, Math.max(0, (s - from) / (1 - from)));
  return (start + (end - start) * p) / (Math.max(s, 0.01) * end);
}
