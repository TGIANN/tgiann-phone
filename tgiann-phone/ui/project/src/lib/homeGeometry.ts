import type { ScreenRect } from "@/lib/homeIconRects";
import { GRID_CELLS, GRID_COLS, GRID_ROWS, cellToXY, spanOf, type HomeItem } from "@/lib/homeLayout";
import type { WidgetSpan } from "@/lib/widgets";

/** Home screen geometry in screen units (390 x 844 canvas). */
export const SCREEN_W = 390;
export const SCREEN_H = 844;
export const ICON = 60;
export const ICON_R = 13.5;
export const COL_PITCH = 90;
export const ROW_PITCH = 98;
export const GRID_LEFT = 30;
export const GRID_TOP = 88;
export const LABEL_GAP = 5;
export const LABEL_W = 84;
export const LABEL_H = 14;
export const WIDGET_BLEED = 4;
export const WIDGET_R = 22;
export const SEARCH_TOP = 682;
export const DOCK = { x: 16, y: 730, w: 358, h: 98, r: 34, pad: 18 } as const;
export const DOCK_PITCH = (DOCK.w - 2 * DOCK.pad - ICON) / 3;
export const FOLDER_PANEL = { x: 47, y: 274, w: 296, h: 296, r: 38 } as const;
export const FOLDER_COLS = 3;
export const FOLDER_PAGE_SIZE = 9;
export const FOLDER_PITCH = 88;
export const FOLDER_INSET_X = 30;
export const FOLDER_INSET_Y = 24;
export const EDIT_BAR_Y = 29.5;

export function rectCenter(r: ScreenRect): { x: number; y: number } {
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

export function inRect(r: ScreenRect, x: number, y: number, pad = 0): boolean {
  return x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad;
}

/** Icon rect of a cell, relative to its own page. */
export function iconRect(cell: number): ScreenRect {
  const { x, y } = cellToXY(cell);
  return { x: GRID_LEFT + x * COL_PITCH, y: GRID_TOP + y * ROW_PITCH, w: ICON, h: ICON };
}

export function widgetRect(cell: number, span: WidgetSpan): ScreenRect {
  const { x, y } = cellToXY(cell);
  return {
    x: GRID_LEFT + x * COL_PITCH - WIDGET_BLEED,
    y: GRID_TOP + y * ROW_PITCH,
    w: (span.x - 1) * COL_PITCH + ICON + 2 * WIDGET_BLEED,
    h: (span.y - 1) * ROW_PITCH + ICON,
  };
}

/** Visual rect of an item (icon or widget), relative to its page. */
export function itemRect(item: HomeItem): ScreenRect {
  return item.type === "widget" ? widgetRect(item.cell, spanOf(item)) : iconRect(item.cell);
}

/** Grid cell under a point on `page`, or null outside the grid. */
export function cellAtPoint(page: number, x: number, y: number): number | null {
  const col = Math.floor((x - (GRID_LEFT - (COL_PITCH - ICON) / 2)) / COL_PITCH);
  const row = Math.floor((y - (GRID_TOP - 19)) / ROW_PITCH);
  if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return null;
  return page * GRID_CELLS + row * GRID_COLS + col;
}

/** Point inside the central 60% of the icon at `cell`. */
export function iconCoreHit(cell: number, x: number, y: number): boolean {
  const r = iconRect(cell);
  const inset = ICON * 0.2;
  return x >= r.x + inset && x <= r.x + r.w - inset && y >= r.y + inset && y <= r.y + r.h - inset;
}

export function dockSlotRect(index: number, count: number): ScreenRect {
  const n = Math.max(1, count);
  const groupW = ICON + (n - 1) * DOCK_PITCH;
  const start = DOCK.x + (DOCK.w - groupW) / 2;
  return { x: start + index * DOCK_PITCH, y: DOCK.y + (DOCK.h - ICON) / 2, w: ICON, h: ICON };
}

/** Nearest of `count` dock slots to x. */
export function dockIndexAt(x: number, count: number): number {
  let best = 0;
  let bestDist = Infinity;
  for (let i = 0; i < count; i++) {
    const d = Math.abs(rectCenter(dockSlotRect(i, count)).x - x);
    if (d < bestDist) {
      best = i;
      bestDist = d;
    }
  }
  return best;
}

/** Tile rect of a slot inside the open folder panel (index within its page). */
export function folderTileRect(localIndex: number): ScreenRect {
  const col = localIndex % FOLDER_COLS;
  const row = Math.floor(localIndex / FOLDER_COLS);
  return {
    x: FOLDER_PANEL.x + FOLDER_INSET_X + col * FOLDER_PITCH,
    y: FOLDER_PANEL.y + FOLDER_INSET_Y + row * FOLDER_PITCH,
    w: ICON,
    h: ICON,
  };
}

/** Insertion slot under a point inside the folder panel, or null outside it. */
export function folderSlotAt(x: number, y: number, page: number, count: number): number | null {
  if (!inRect(FOLDER_PANEL, x, y, 10)) return null;
  const rx = x - FOLDER_PANEL.x;
  const ry = y - FOLDER_PANEL.y;
  const col = Math.max(0, Math.min(FOLDER_COLS - 1, Math.floor((rx - 16) / FOLDER_PITCH)));
  const row = Math.max(0, Math.min(2, Math.floor((ry - 10) / FOLDER_PITCH)));
  return Math.min(count, page * FOLDER_PAGE_SIZE + row * FOLDER_COLS + col);
}
