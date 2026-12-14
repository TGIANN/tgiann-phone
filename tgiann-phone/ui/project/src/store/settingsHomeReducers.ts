import type { PayloadAction } from "@reduxjs/toolkit";
import { MAX_PAGES, areaIsFree, findFreeArea, findFreeCell, pageOfCell, spanOf, type HomeItem } from "@/lib/homeLayout";
import { WIDGETS, widgetSpan, type WidgetSize } from "@/lib/widgets";
import { keepUndrawnApps } from "@/lib/homeResolve";
import { DOCK_MAX, type SettingsState } from "@/store/settingsTypes";

/** Dock and home grid placement reducers, spread into the settings slice. */
export const homeReducers = {
  /** Dragging a grid app onto the dock. The resolver drops it from the grid. */
  addToDock: (s: SettingsState, a: PayloadAction<{ appId: string; index?: number }>) => {
    const { appId, index } = a.payload;
    if (s.dockApps.length >= DOCK_MAX || s.dockApps.includes(appId)) return;
    s.dockApps.splice(Math.min(index ?? s.dockApps.length, s.dockApps.length), 0, appId);
    s.homeLayout = s.homeLayout.filter((item) => !(item.type === "app" && item.id === appId));
  },
  /** The app returns to the grid via the resolver. */
  removeFromDock: (s: SettingsState, a: PayloadAction<string>) => {
    s.dockApps = s.dockApps.filter((id) => id !== a.payload);
  },
  moveInDock: (s: SettingsState, a: PayloadAction<{ appId: string; index: number }>) => {
    const from = s.dockApps.indexOf(a.payload.appId);
    if (from === -1) return;
    s.dockApps.splice(from, 1);
    s.dockApps.splice(Math.min(a.payload.index, s.dockApps.length), 0, a.payload.appId);
  },
  dockToGrid: (s: SettingsState, a: PayloadAction<{ appId: string; cell: number }>) => {
    const { appId, cell } = a.payload;
    if (!s.dockApps.includes(appId)) return;
    s.dockApps = s.dockApps.filter((id) => id !== appId);
    const target = areaIsFree(s.homeLayout, cell, { x: 1, y: 1 }) ? cell : findFreeCell(s.homeLayout);
    if (target !== null) s.homeLayout.push({ type: "app", id: appId, cell: target });
  },
  /** Finished home drag: the whole grid plus the dock in one step. */
  applyHomeDrag: (s: SettingsState, a: PayloadAction<{ layout: HomeItem[]; dockApps: string[] }>) => {
    const next = keepUndrawnApps(s.homeLayout, s.dockApps, a.payload.layout, a.payload.dockApps.slice(0, DOCK_MAX));
    s.homeLayout = next.layout;
    s.dockApps = next.dock;
  },
  hideWidget: (s: SettingsState, a: PayloadAction<string>) => {
    if (!s.hiddenWidgets.includes(a.payload)) s.hiddenWidgets.push(a.payload);
    s.homeLayout = s.homeLayout.filter((item) => !(item.type === "widget" && item.id === a.payload));
  },
  unhideWidget: (s: SettingsState, a: PayloadAction<string>) => {
    const meta = WIDGETS[a.payload];
    if (!meta) return;
    const cell = findFreeArea(s.homeLayout, widgetSpan(a.payload));
    if (cell === null) return;
    s.hiddenWidgets = s.hiddenWidgets.filter((id) => id !== a.payload);
    s.homeLayout.push({ type: "widget", id: a.payload, cell, size: meta.sizes[0] });
  },
  /** Widget gallery: places (or moves/resizes) the widget on `page`, else the next page with room. */
  addWidget: (s: SettingsState, a: PayloadAction<{ id: string; size: WidgetSize; page: number }>) => {
    const { id, size, page } = a.payload;
    const meta = WIDGETS[id];
    if (!meta) return;
    const resolved = meta.sizes.includes(size) ? size : meta.sizes[0];
    const span = widgetSpan(id, resolved);
    const rest = s.homeLayout.filter((item) => !(item.type === "widget" && item.id === id));
    const from = Math.max(0, Math.min(MAX_PAGES - 1, page));
    const cell = findFreeArea(rest, span, undefined, from) ?? findFreeArea(rest, span);
    if (cell === null) return;
    s.homeLayout = [...rest, { type: "widget", id, cell, size: resolved }];
    s.hiddenWidgets = s.hiddenWidgets.filter((w) => w !== id);
  },
  /** Context menu size change; relocates to the first free area when it no longer fits. */
  resizeWidget: (s: SettingsState, a: PayloadAction<{ id: string; size: WidgetSize }>) => {
    const item = s.homeLayout.find((i) => i.type === "widget" && i.id === a.payload.id);
    if (!item || item.type !== "widget" || !WIDGETS[item.id]?.sizes.includes(a.payload.size)) return;
    const span = widgetSpan(item.id, a.payload.size);
    const page = pageOfCell(item.cell);
    const cell = areaIsFree(s.homeLayout, item.cell, span, item.id)
      ? item.cell
      : (findFreeArea(s.homeLayout, span, item.id, page) ?? findFreeArea(s.homeLayout, span, item.id));
    if (cell === null) return;
    item.cell = cell;
    item.size = a.payload.size;
  },
  /** App leaves the grid, the dock and any folder into the hidden pool. */
  hideApp: (s: SettingsState, a: PayloadAction<string>) => {
    if (!s.hiddenApps.includes(a.payload)) s.hiddenApps.push(a.payload);
    s.dockApps = s.dockApps.filter((id) => id !== a.payload);
    s.homeLayout = s.homeLayout
      .map((item) => (item.type === "folder" ? { ...item, apps: item.apps.filter((id) => id !== a.payload) } : item))
      .filter((item) => {
        if (item.type === "app") return item.id !== a.payload;
        if (item.type === "folder") return item.apps.length > 0;
        return true;
      });
  },
  unhideApp: (s: SettingsState, a: PayloadAction<string>) => {
    const cell = findFreeCell(s.homeLayout);
    if (cell === null) return;
    s.hiddenApps = s.hiddenApps.filter((id) => id !== a.payload);
    s.homeLayout.push({ type: "app", id: a.payload, cell });
  },
  moveItemToCell: (s: SettingsState, a: PayloadAction<{ itemId: string; cell: number }>) => {
    const item = s.homeLayout.find((i) => i.id === a.payload.itemId);
    if (!item) return;
    if (!areaIsFree(s.homeLayout, a.payload.cell, spanOf(item), item.id)) return;
    item.cell = a.payload.cell;
  },
};
