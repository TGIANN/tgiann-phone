import { APPS, DEFAULT_APP_ORDER } from "@/lib/apps";
import { DOCK_MAX } from "@/store/settingsTypes";
import { DEFAULT_WIDGETS, WIDGETS, widgetSpan, type WidgetSize, type WidgetSpan } from "@/lib/widgets";
import {
  FOLDER_NAME_MAX,
  GRID_CELLS,
  TOTAL_CELLS,
  areaCells,
  areaFits,
  isHomeApp,
  pageOfCell,
  type HomeItem,
} from "@/lib/homeLayout";

const ONE: WidgetSpan = { x: 1, y: 1 };

/** Which app ids the home grid may hold; the static registry when omitted. */
export interface HomeAppRegistry {
  /** Placeable on the home grid now (enabled, installed, registered). */
  isApp: (id: string) => boolean;
  /** Installed custom id not registered yet: keeps its place, drawn as nothing. */
  isPending: (id: string) => boolean;
  /** Custom apps appended to a free cell when missing from the layout. */
  customOrder: string[];
}

const STATIC_REGISTRY: HomeAppRegistry = { isApp: isHomeApp, isPending: () => false, customOrder: [] };

function validSize(id: string, size: unknown): WidgetSize {
  const sizes = WIDGETS[id]?.sizes ?? ["small"];
  return typeof size === "string" && sizes.includes(size as WidgetSize) ? (size as WidgetSize) : sizes[0];
}

/**
 * Sanitizes a stored layout: unknown, hidden, docked and duplicate entries dropped, folders
 * with one app unwrapped, empty folders removed, widget sizes normalized, overlapping or
 * out-of-range items moved to the first free cells in order, missing defaults appended.
 * Pending custom apps keep their cells. Idempotent: resolving a resolved layout returns an equal layout.
 */
export function resolveHomeLayout(
  layout: HomeItem[] | undefined,
  legacyOrder: string[],
  hidden: string[],
  hiddenWidgets: string[],
  dockApps: string[],
  registry: HomeAppRegistry = STATIC_REGISTRY
): HomeItem[] {
  const usable = (id: string) => (registry.isApp(id) || registry.isPending(id)) && !hidden.includes(id) && !dockApps.includes(id);
  const placeable = (id: string) => registry.isApp(id) && usable(id);
  const seen = new Set<string>();
  const seenWidgets = new Set<string>();
  const used = new Set<number>();
  const result: HomeItem[] = [];

  const claim = (wanted: unknown, span: WidgetSpan): number | null => {
    const fits = (cell: number) => areaFits(cell, span) && areaCells(cell, span).every((c) => !used.has(c));
    let cell: number | null = null;
    if (typeof wanted === "number" && Number.isInteger(wanted) && fits(wanted)) cell = wanted;
    else {
      for (let c = 0; c < TOTAL_CELLS; c++) {
        if (fits(c)) {
          cell = c;
          break;
        }
      }
    }
    if (cell !== null) areaCells(cell, span).forEach((c) => used.add(c));
    return cell;
  };

  const pushApp = (id: string, wanted: unknown) => {
    const cell = claim(wanted, ONE);
    if (cell === null) return;
    seen.add(id);
    result.push({ type: "app", id, cell });
  };

  const pushWidget = (id: string, wanted: unknown, size: unknown) => {
    if (!WIDGETS[id] || hiddenWidgets.includes(id) || seenWidgets.has(id)) return;
    const resolved = validSize(id, size);
    const cell = claim(wanted, widgetSpan(id, resolved));
    if (cell === null) return;
    seenWidgets.add(id);
    result.push({ type: "widget", id, cell, size: resolved });
  };

  for (const item of layout ?? []) {
    if (item?.type === "app") {
      if (usable(item.id) && !seen.has(item.id)) pushApp(item.id, item.cell);
    } else if (item?.type === "widget") {
      pushWidget(item.id, item.cell, item.size);
    } else if (item?.type === "folder" && Array.isArray(item.apps)) {
      const apps = item.apps.filter((id, i) => usable(id) && !seen.has(id) && item.apps.indexOf(id) === i);
      if (apps.length >= 2) {
        const cell = claim(item.cell, ONE);
        if (cell === null) continue;
        apps.forEach((id) => seen.add(id));
        const name = typeof item.name === "string" ? item.name.slice(0, FOLDER_NAME_MAX) : "";
        result.push({ type: "folder", id: item.id, name, apps, cell });
      } else if (apps.length === 1) {
        pushApp(apps[0], item.cell);
      }
    }
  }

  for (const preset of DEFAULT_WIDGETS) pushWidget(preset.id, preset.cell, preset.size);

  if (!layout?.length) {
    for (const id of legacyOrder) if (placeable(id) && !seen.has(id)) pushApp(id, null);
  }
  for (const id of DEFAULT_APP_ORDER) if (placeable(id) && !seen.has(id)) pushApp(id, null);
  for (const id of registry.customOrder) if (placeable(id) && !seen.has(id)) pushApp(id, null);

  return result;
}

/** The layout as drawn: pending apps left out, folders keep their visible apps. */
export function visibleLayout(layout: HomeItem[], isPending: (id: string) => boolean, isApp: (id: string) => boolean): HomeItem[] {
  const widgetOff = (id: string) => { const app = WIDGETS[id]?.app; return app !== undefined && !isApp(app); };
  if (!layout.some((item) => (item.type === "app" && isPending(item.id)) || (item.type === "folder" && item.apps.some(isPending)) || (item.type === "widget" && widgetOff(item.id)))) return layout;
  const out: HomeItem[] = [];
  for (const item of layout) {
    if (item.type === "app") {
      if (!isPending(item.id)) out.push(item);
    } else if (item.type === "folder") {
      const apps = item.apps.filter((id) => !isPending(id));
      if (apps.length === item.apps.length) out.push(item);
      else if (apps.length > 0) out.push({ ...item, apps });
    } else if (!widgetOff(item.id)) out.push(item);
  }
  return out;
}

/**
 * A drag works on the drawn layout, which leaves out pending custom apps. Every custom id of the
 * previous grid or dock missing from the result comes back in place: folders keep their members,
 * the dock keeps them while it has room, the rest land on the grid (the resolver frees overlaps).
 */
export function keepUndrawnApps(prevLayout: HomeItem[], prevDock: string[], layout: HomeItem[], dock: string[]): { layout: HomeItem[]; dock: string[] } {
  const present = new Set<string>(dock);
  for (const item of layout) {
    if (item.type === "app") present.add(item.id);
    else if (item.type === "folder") item.apps.forEach((id) => present.add(id));
  }
  const lost = (id: string) => !Object.prototype.hasOwnProperty.call(APPS, id) && !present.has(id);
  const nextLayout = [...layout];
  const nextDock = [...dock];
  for (const item of prevLayout) {
    if (item.type === "app" && lost(item.id)) nextLayout.push(item);
    if (item.type !== "folder") continue;
    const members = item.apps.filter(lost);
    if (members.length === 0) continue;
    const index = nextLayout.findIndex((i) => i.type === "folder" && i.id === item.id);
    const kept = index === -1 ? null : nextLayout[index];
    if (kept?.type === "folder") nextLayout[index] = { ...kept, apps: [...kept.apps, ...members] };
    else if (members.length >= 2) nextLayout.push({ ...item, apps: members });
    else nextLayout.push({ type: "app", id: members[0], cell: item.cell });
  }
  for (const id of prevDock) {
    if (!lost(id)) continue;
    if (nextDock.length < DOCK_MAX) nextDock.push(id);
    else nextLayout.push({ type: "app", id, cell: -1 });
  }
  const changed = nextLayout.length !== layout.length || nextDock.length !== dock.length || nextLayout.some((item, i) => item !== layout[i]);
  return changed ? { layout: nextLayout, dock: nextDock } : { layout, dock };
}

export function sameLayout(a: HomeItem[], b: HomeItem[]): boolean {
  return a === b || JSON.stringify(a) === JSON.stringify(b);
}

/** Drops empty pages; `pageMap[oldPage]` is the page index after compaction. */
export function compactPages(layout: HomeItem[]): { layout: HomeItem[]; pageMap: number[]; changed: boolean } {
  const pages = [...new Set(layout.map((item) => pageOfCell(item.cell)))].sort((a, b) => a - b);
  const maxPage = pages[pages.length - 1] ?? 0;
  const pageMap: number[] = [];
  let next = 0;
  for (let p = 0; p <= maxPage; p++) {
    pageMap[p] = Math.max(0, pages.includes(p) ? next++ : next - 1);
  }
  const changed = pages.some((p, i) => p !== i);
  if (!changed) return { layout, pageMap, changed };
  return {
    layout: layout.map((item) => {
      const page = pageOfCell(item.cell);
      return { ...item, cell: pageMap[page] * GRID_CELLS + (item.cell % GRID_CELLS) };
    }),
    pageMap,
    changed,
  };
}

/** Folders with one app become that app, empty folders disappear. `keepId` is left alone. */
export function normalizeFolders(layout: HomeItem[], keepId?: string | null): HomeItem[] {
  let changed = false;
  const out: HomeItem[] = [];
  for (const item of layout) {
    if (item.type !== "folder" || item.id === keepId || item.apps.length >= 2) {
      out.push(item);
      continue;
    }
    changed = true;
    if (item.apps.length === 1) out.push({ type: "app", id: item.apps[0], cell: item.cell });
  }
  return changed ? out : layout;
}
