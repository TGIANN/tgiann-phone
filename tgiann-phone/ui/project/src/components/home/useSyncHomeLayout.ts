import { useCallback } from "react";
import { useStore } from "react-redux";
import { fetchNui } from "@/lib/nui";
import type { RootState } from "@/app/store";

/** Pushes the post-dispatch home layout, hidden apps/widgets and dock to the server. */
export function useSyncHomeLayout() {
  const store = useStore<RootState>();

  return useCallback(() => {
    const settings = store.getState().settings;
    fetchNui("updateHomeLayout", {
      layout: settings.homeLayout,
      hidden: settings.hiddenApps,
      hiddenWidgets: settings.hiddenWidgets,
      dock: settings.dockApps,
    }).catch(() => {});
  }, [store]);
}
