import { useEffect, useRef } from "react";
import { createSelector } from "@reduxjs/toolkit";
import { shallowEqual } from "react-redux";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import type { RootState } from "@/app/store";
import { setDockApps, setHiddenApps, setHomeLayout } from "@/store/settingsSlice";
import { selectHomeRegistry } from "@/store/appsSelectors";
import { MAX_PAGES, pagesUsed, type HomeItem } from "@/lib/homeLayout";
import { compactPages, resolveHomeLayout, sameLayout, visibleLayout } from "@/lib/homeResolve";
import { useSyncHomeLayout } from "@/components/home/useSyncHomeLayout";

/** The stored layout sanitized against the app registry (pending custom apps included). */
const selectResolvedLayout = createSelector(
  [
    (s: RootState) => s.settings.homeLayout,
    (s: RootState) => s.settings.appOrder,
    (s: RootState) => s.settings.hiddenApps,
    (s: RootState) => s.settings.hiddenWidgets,
    (s: RootState) => s.settings.dockApps,
    selectHomeRegistry,
  ],
  (layout, legacy, hidden, hiddenWidgets, dock, registry) => resolveHomeLayout(layout, legacy, hidden, hiddenWidgets, dock, registry)
);

const selectVisibleLayout = createSelector([selectResolvedLayout, selectHomeRegistry], (layout, registry) => visibleLayout(layout, registry.isPending, registry.isApp));

/** Stored dock without apps that are gone for good (disabled, uninstalled); pending custom apps stay. */
const selectKeptDock = createSelector([(s: RootState) => s.settings.dockApps, selectHomeRegistry], (dock, registry) => {
  const kept = dock.filter((id) => registry.isApp(id) || registry.isPending(id));
  return kept.length === dock.length ? dock : kept;
});

/** Hidden apps minus the ones uninstalled since: a reinstall lands on the grid again. */
const selectKeptHidden = createSelector([(s: RootState) => s.settings.hiddenApps, (s: RootState) => s.apps.installedState], (hidden, installed) => {
  const kept = hidden.filter((id) => !(Object.prototype.hasOwnProperty.call(installed, id) && installed[id] === false));
  return kept.length === hidden.length ? hidden : kept;
});

const selectVisibleDock = createSelector([selectKeptDock, selectHomeRegistry], (dock, registry) => {
  const shown = dock.filter(registry.isApp);
  return shown.length === dock.length ? dock : shown;
});

/** The home layout as drawn, resolved once per stored-layout or registry change. */
export function useHomeLayout(): HomeItem[] {
  return useAppSelector(selectVisibleLayout);
}

/** Dock apps that can be drawn and launched. */
export function useVisibleDock(): string[] {
  return useAppSelector(selectVisibleDock);
}

/** The phone flags the home screen reacts to (one shallow-compared subscription). */
export function useHomePhoneState() {
  return useAppSelector(
    (s) => ({
      homeEditMode: s.phone.homeEditMode,
      openFolderId: s.phone.openFolderId,
      homePage: s.phone.homePage,
      activeApp: s.phone.activeApp,
      appSwitcherOpen: s.phone.appSwitcherOpen,
      homeSearchOpen: s.phone.homeSearchOpen,
      widgetGalleryOpen: s.phone.widgetGalleryOpen,
      addAppSheetOpen: s.phone.addAppSheetOpen,
      darkLabel: s.phone.wallpaperTone.body === "dark",
    }),
    shallowEqual
  );
}

/** Pages shown: the used ones, plus one empty page while editing. */
export function useHomePageCount(layout: HomeItem[], editMode: boolean): number {
  const used = pagesUsed(layout);
  return editMode ? Math.min(MAX_PAGES, used + 1) : used;
}

/**
 * Keeps the store equal to the resolved layout and dock (migrates old saves once, drops apps
 * that are gone) and drops empty pages when edit mode ends. `onPagesCompacted` maps the current page across.
 */
export function useHomeLayoutUpkeep(editMode: boolean, onPagesCompacted: (pageMap: number[]) => void) {
  const dispatch = useAppDispatch();
  const sync = useSyncHomeLayout();
  const layout = useAppSelector(selectResolvedLayout);
  const stored = useAppSelector((s) => s.settings.homeLayout);
  const dock = useAppSelector(selectKeptDock);
  const storedDock = useAppSelector((s) => s.settings.dockApps);
  const hidden = useAppSelector(selectKeptHidden);
  const storedHidden = useAppSelector((s) => s.settings.hiddenApps);
  const wasEditing = useRef(editMode);

  useEffect(() => {
    const layoutChanged = !sameLayout(layout, stored);
    const dockChanged = dock !== storedDock;
    const hiddenChanged = hidden !== storedHidden;
    if (!layoutChanged && !dockChanged && !hiddenChanged) return;
    if (hiddenChanged) dispatch(setHiddenApps(hidden));
    if (dockChanged) dispatch(setDockApps(dock));
    if (layoutChanged) dispatch(setHomeLayout(layout));
    if (stored.length > 0) sync();
  }, [layout, stored, dock, storedDock, hidden, storedHidden, dispatch, sync]);

  useEffect(() => {
    const leaving = wasEditing.current && !editMode;
    wasEditing.current = editMode;
    if (!leaving) return;
    const compacted = compactPages(layout);
    if (!compacted.changed) return;
    dispatch(setHomeLayout(compacted.layout));
    sync();
    onPagesCompacted(compacted.pageMap);
  }, [editMode, layout, dispatch, sync, onPagesCompacted]);
}
