/** Rect in screen units (1u = var(--u)), relative to the screen's top-left corner. */
export interface ScreenRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

let rects = new Map<string, ScreenRect>();

/** Home screen publishes where every visible app icon sits (current page, dock, open folder). Pure layout math, no DOM. */
export function setHomeIconRects(next: Map<string, ScreenRect>) {
  rects = next;
}

/** Launch/close zoom target for an app, or null when its icon is not on screen. */
export function getHomeIconRect(appId: string): ScreenRect | null {
  return rects.get(appId) ?? null;
}
