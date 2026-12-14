import {
  GRID_CELLS,
  areaCells,
  areaFits,
  clampAreaCell,
  occupiedCellsOf,
  pageOfCell,
  spanOf,
  type HomeItem,
} from "@/lib/homeLayout";

export interface Placement {
  /** Every other item at its (possibly pushed) position. */
  others: HomeItem[];
  /** Anchor cell the dragged item lands on. */
  cell: number;
}

function ownerMap(layout: HomeItem[]): Map<number, HomeItem> {
  const map = new Map<number, HomeItem>();
  for (const item of layout) for (const c of occupiedCellsOf(item)) map.set(c, item);
  return map;
}

/** 1x1 insert: the occupant and the icons after it shift forward into the next free
 *  cells of the page (widget areas are skipped). Null when the page has no room. */
function insertIcon(others: HomeItem[], cell: number): Placement | null {
  const owners = ownerMap(others);
  const first = owners.get(cell);
  if (first?.type === "widget") return null;
  if (!first) return { others, cell };
  const moved = new Map<string, number>();
  const pageEnd = (pageOfCell(cell) + 1) * GRID_CELLS;
  let carry: HomeItem | null = first;
  for (let c = cell + 1; c < pageEnd && carry; c++) {
    const occ = owners.get(c);
    if (occ?.type === "widget") continue;
    moved.set(carry.id, c);
    carry = occ ?? null;
  }
  if (carry) return null;
  return {
    others: others.map((item) => {
      const next = item.type !== "widget" ? moved.get(item.id) : undefined;
      return next === undefined ? item : { ...item, cell: next };
    }),
    cell,
  };
}

/** Widget drop: icons inside the target area move to the page's free cells, searched
 *  from the area forward and then from the top. Null when a widget overlaps or no room. */
function placeWidget(others: HomeItem[], item: HomeItem, wanted: number): Placement | null {
  const span = spanOf(item);
  const cell = clampAreaCell(wanted, span);
  if (!areaFits(cell, span)) return null;
  const area = new Set(areaCells(cell, span));
  const owners = ownerMap(others);
  const displaced: HomeItem[] = [];
  for (const c of area) {
    const occ = owners.get(c);
    if (!occ) continue;
    if (occ.type === "widget") return null;
    if (!displaced.includes(occ)) displaced.push(occ);
  }
  if (displaced.length === 0) return { others, cell };
  displaced.sort((a, b) => a.cell - b.cell);
  const pageStart = pageOfCell(cell) * GRID_CELLS;
  const order: number[] = [];
  for (let i = 0; i < GRID_CELLS; i++) order.push(pageStart + ((cell - pageStart + i) % GRID_CELLS));
  const free = order.filter((c) => !area.has(c) && (!owners.has(c) || displaced.includes(owners.get(c)!)));
  if (free.length < displaced.length) return null;
  const moved = new Map(displaced.map((d, i) => [d.id, free[i]]));
  return {
    others: others.map((o) => (o.type !== "widget" && moved.has(o.id) ? { ...o, cell: moved.get(o.id)! } : o)),
    cell,
  };
}

/** Where the dragged item lands if dropped on `cell`, and how the rest of the page reflows. */
export function placeItem(others: HomeItem[], item: HomeItem, cell: number): Placement | null {
  if (item.type === "widget") return placeWidget(others, item, cell);
  if (!areaFits(cell, { x: 1, y: 1 })) return null;
  return insertIcon(others, cell);
}

export function insertAt<T>(list: T[], index: number, value: T): T[] {
  const next = [...list];
  next.splice(Math.max(0, Math.min(index, next.length)), 0, value);
  return next;
}
