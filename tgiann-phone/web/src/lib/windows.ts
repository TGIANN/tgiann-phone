/** Geometry of the unfolded screen's windows, in units of the screen box (the 780x844 canvas plus its 2u bleed on each side). */
export type SplitAxis = "row" | "column";
export type SplitZone = "left" | "right" | "top" | "bottom";

export interface SplitLayout {
  first: string;
  /** null = the second half is still choosing its app. */
  second: string | null;
  axis: SplitAxis;
  /** Share of the work area the first window takes. */
  ratio: number;
}

export interface PaneRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const WORK_AREA: PaneRect = { x: 0, y: 0, w: 784, h: 848 };
export const PANE_GAP = 6;
export const SPLIT_RATIO_MIN = 0.3;
export const SPLIT_RATIO_MAX = 0.7;
/** A window at least this wide counts as a large screen. */
export const LARGE_W = 600;
/** Width a phone layout is designed for. */
export const PHONE_BOX_W = 394;

/** Built-in apps with a list and detail column on a large window; the others stretch their phone layout. */
const TWO_COLUMN_APPS = new Set([
  "appmarket",
  "bank",
  "billing",
  "calendar",
  "contacts",
  "gallery",
  "health",
  "kiwitter",
  "mail",
  "maps",
  "messages",
  "notes",
  "phone",
  "settings",
  "voice",
]);

export function appHasTwoColumns(appId: string) {
  return TWO_COLUMN_APPS.has(appId);
}

export function splitRects(axis: SplitAxis, ratio: number): [PaneRect, PaneRect] {
  const { w, h } = WORK_AREA;
  if (axis === "row") {
    const first = Math.round((w - PANE_GAP) * ratio);
    return [
      { x: 0, y: 0, w: first, h },
      { x: first + PANE_GAP, y: 0, w: w - first - PANE_GAP, h },
    ];
  }
  const first = Math.round((h - PANE_GAP) * ratio);
  return [
    { x: 0, y: 0, w, h: first },
    { x: 0, y: first + PANE_GAP, w, h: h - first - PANE_GAP },
  ];
}

/** Rect a drop zone of the taskbar drag fills. */
export function zoneRect(zone: SplitZone): PaneRect {
  const [first, second] = splitRects(zone === "left" || zone === "right" ? "row" : "column", 0.5);
  return zone === "left" || zone === "top" ? first : second;
}

/** Drop zone under a point of the work area (0-1 on each axis); null = the middle, the app takes the whole screen. */
export function zoneAt(nx: number, ny: number): SplitZone | null {
  if (nx > 0.3 && nx < 0.7 && ny > 0.3 && ny < 0.7) return null;
  const dx = nx - 0.5;
  const dy = ny - 0.5;
  if (Math.abs(dx) >= Math.abs(dy)) return dx < 0 ? "left" : "right";
  return dy < 0 ? "top" : "bottom";
}
