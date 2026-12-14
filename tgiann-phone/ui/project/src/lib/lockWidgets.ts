/* Lock screen widgets: small circles and two-cell rectangles in one row under the clock, plus one inline widget
   beside the date. A placed widget is saved as "<id>.<size>". */

export type LockWidgetSize = "circle" | "rect";

export interface LockWidgetDef {
  /** Lang key of the name. */
  label: string;
  sizes: LockWidgetSize[];
  /** Can sit beside the date. */
  inline: boolean;
}

export const LOCK_WIDGETS: Record<string, LockWidgetDef> = {
  weather: { label: "UI_LOCKW_WEATHER", sizes: ["circle", "rect"], inline: true },
  alarm: { label: "UI_LOCKW_ALARM", sizes: ["circle", "rect"], inline: true },
  calendar: { label: "UI_LOCKW_CALENDAR", sizes: ["circle", "rect"], inline: true },
  worldclock: { label: "UI_LOCKW_WORLD", sizes: ["circle", "rect"], inline: true },
  notifs: { label: "UI_LOCKW_NOTIFS", sizes: ["circle"], inline: true },
  activity: { label: "UI_LOCKW_ACTIVITY", sizes: ["circle", "rect"], inline: true },
  steps: { label: "UI_LOCKW_STEPS", sizes: ["circle", "rect"], inline: true },
  heart: { label: "UI_LOCKW_HEART", sizes: ["circle", "rect"], inline: true },
};

/** Cells in the row; a circle takes one, a rectangle two. */
export const LOCK_ROW_UNITS = 4;
export const SIZE_UNITS: Record<LockWidgetSize, number> = { circle: 1, rect: 2 };
export const LOCK_CELL = 72;
export const LOCK_GAP = 12;
export const LOCK_ROW_W = LOCK_ROW_UNITS * LOCK_CELL + (LOCK_ROW_UNITS - 1) * LOCK_GAP;

export interface PlacedWidget {
  id: string;
  size: LockWidgetSize;
}

export const widgetWidth = (size: LockWidgetSize) => SIZE_UNITS[size] * LOCK_CELL + (SIZE_UNITS[size] - 1) * LOCK_GAP;

export const slotKey = (w: PlacedWidget) => `${w.id}.${w.size}`;

/** Saved slots to widgets, dropping unknown ones and whatever no longer fits the row. */
export function readSlots(slots: string[]): PlacedWidget[] {
  const placed: PlacedWidget[] = [];
  let units = 0;
  for (const slot of slots) {
    const [id, size] = slot.split(".") as [string, LockWidgetSize];
    const def = LOCK_WIDGETS[id];
    if (!def || !def.sizes.includes(size) || units + SIZE_UNITS[size] > LOCK_ROW_UNITS) continue;
    placed.push({ id, size });
    units += SIZE_UNITS[size];
  }
  return placed;
}

export const usedUnits = (placed: PlacedWidget[]) => placed.reduce((sum, w) => sum + SIZE_UNITS[w.size], 0);

/** Left edge (u) of each widget: from the left margin under a left clock, centered under a full width one. */
export function widgetLefts(placed: PlacedWidget[], centered: boolean): number[] {
  const rowW = placed.reduce((sum, w) => sum + widgetWidth(w.size), 0) + Math.max(0, placed.length - 1) * LOCK_GAP;
  let x = centered ? (390 - rowW) / 2 : 16;
  return placed.map((w) => {
    const left = x;
    x += widgetWidth(w.size) + LOCK_GAP;
    return left;
  });
}
