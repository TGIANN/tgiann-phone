import { APPS } from "@/lib/apps";
import { widgetSpan, type WidgetSize, type WidgetSpan } from "@/lib/widgets";

export const GRID_COLS = 4;
export const GRID_ROWS = 6;
export const GRID_CELLS = GRID_COLS * GRID_ROWS;
export const MAX_PAGES = 5;
/** Cells span pages: cell = page * GRID_CELLS + row * GRID_COLS + col. */
export const TOTAL_CELLS = GRID_CELLS * MAX_PAGES;
export const FOLDER_NAME_MAX = 20;

export interface HomeAppItem {
  type: "app";
  id: string;
  cell: number;
}

export interface HomeFolderItem {
  type: "folder";
  id: string;
  name: string;
  apps: string[];
  cell: number;
}

export interface HomeWidgetItem {
  type: "widget";
  /** Widget kind, key of the WIDGETS registry. One instance per id. */
  id: string;
  /** Top-left cell of the spanned area. */
  cell: number;
  size?: WidgetSize;
}

export type HomeItem = HomeAppItem | HomeFolderItem | HomeWidgetItem;

const ONE: WidgetSpan = { x: 1, y: 1 };

export function isHomeApp(id: string): boolean {
  return APPS[id]?.home === true;
}

export function newFolderId(): string {
  return `f_${Date.now().toString(36)}_${Math.floor(Math.random() * 1e4)}`;
}

/** Stable identity across item kinds (a widget and an app may share an id). */
export function itemKey(item: Pick<HomeItem, "type" | "id">): string {
  return `${item.type}:${item.id}`;
}

export function spanOf(item: HomeItem): WidgetSpan {
  return item.type === "widget" ? widgetSpan(item.id, item.size) : ONE;
}

export function cellToXY(cell: number): { x: number; y: number } {
  const local = cell % GRID_CELLS;
  return { x: local % GRID_COLS, y: Math.floor(local / GRID_COLS) };
}

export function pageOfCell(cell: number): number {
  return Math.floor(cell / GRID_CELLS);
}

/** Pages holding at least one item (at least 1). */
export function pagesUsed(layout: HomeItem[]): number {
  const maxCell = layout.reduce((max, item) => Math.max(max, item.cell), 0);
  return Math.min(MAX_PAGES, pageOfCell(maxCell) + 1);
}

/** True when the spanned area starting at cell stays inside one page. */
export function areaFits(cell: number, span: WidgetSpan): boolean {
  if (cell < 0 || cell >= TOTAL_CELLS) return false;
  const { x, y } = cellToXY(cell);
  return x + span.x <= GRID_COLS && y + span.y <= GRID_ROWS;
}

export function areaCells(cell: number, span: WidgetSpan): number[] {
  const cells: number[] = [];
  for (let dy = 0; dy < span.y; dy++) {
    for (let dx = 0; dx < span.x; dx++) cells.push(cell + dy * GRID_COLS + dx);
  }
  return cells;
}

export function occupiedCellsOf(item: HomeItem): number[] {
  return areaCells(item.cell, spanOf(item));
}

export function occupiedSet(layout: HomeItem[], excludeId?: string): Set<number> {
  const used = new Set<number>();
  for (const item of layout) {
    if (item.id === excludeId) continue;
    for (const cell of occupiedCellsOf(item)) used.add(cell);
  }
  return used;
}

export function areaIsFree(layout: HomeItem[], cell: number, span: WidgetSpan, excludeId?: string): boolean {
  if (!areaFits(cell, span)) return false;
  const used = occupiedSet(layout, excludeId);
  return areaCells(cell, span).every((c) => !used.has(c));
}

export function itemCoveringCell(layout: HomeItem[], cell: number): HomeItem | undefined {
  return layout.find((item) => occupiedCellsOf(item).includes(cell));
}

/** First free area anchor on pages [fromPage, toPage], or null. */
export function findFreeArea(
  layout: HomeItem[],
  span: WidgetSpan,
  excludeId?: string,
  fromPage = 0,
  toPage = MAX_PAGES - 1
): number | null {
  const used = occupiedSet(layout, excludeId);
  const end = Math.min(TOTAL_CELLS, (toPage + 1) * GRID_CELLS);
  for (let cell = fromPage * GRID_CELLS; cell < end; cell++) {
    if (areaFits(cell, span) && areaCells(cell, span).every((c) => !used.has(c))) return cell;
  }
  return null;
}

export function findFreeCell(layout: HomeItem[]): number | null {
  return findFreeArea(layout, ONE);
}

/** Clamps an area anchor so the span stays inside its page. */
export function clampAreaCell(cell: number, span: WidgetSpan): number {
  const page = pageOfCell(cell);
  const { x, y } = cellToXY(cell);
  const cx = Math.max(0, Math.min(x, GRID_COLS - span.x));
  const cy = Math.max(0, Math.min(y, GRID_ROWS - span.y));
  return page * GRID_CELLS + cy * GRID_COLS + cx;
}
