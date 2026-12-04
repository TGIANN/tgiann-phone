import { fetchNui } from "@/lib/nui";
import type { UnknownAction } from "@reduxjs/toolkit";
import type { RootState } from "@/app/store";
import type { CustomAppLifecycleAction } from "@/types/apps";
import { getCustomApp, syncAppLabels, syncCustomAppRegistry } from "@/lib/apps";
import { removeRecentApp } from "@/store/phoneSlice";
import { relabelBuiltinApps } from "@/store/appsSlice";
import { selectLaunchableSet } from "@/store/appsSelectors";

/** Runs the owner resource's onOpen/onClose/onInstall/onDelete handlers for a custom app. */
export function notifyCustomAppLifecycle(id: string, action: CustomAppLifecycleAction) {
  fetchNui("customAppLifecycle", { id, action }, { mockData: true }).catch(() => {});
}

interface WatchedStore {
  getState: () => RootState;
  subscribe: (listener: () => void) => () => void;
  dispatch: (action: UnknownAction) => unknown;
}

/**
 * Keeps the lib/apps registry mirror in sync, drops recents of apps that are gone (disabled,
 * uninstalled, unregistered) and reports every custom app becoming active or inactive (app switch,
 * home, phone close). Apps without a `ui` only run their use handlers: their window is closed
 * right after the open is sent.
 */
export function watchCustomApps(store: WatchedStore) {
  let custom = store.getState().apps.custom;
  let dict = store.getState().lang.dict;
  let active: string | null = null;
  let launchable = selectLaunchableSet(store.getState());
  syncCustomAppRegistry(custom);
  syncAppLabels(dict);

  store.subscribe(() => {
    const s = store.getState();
    if (s.lang.dict !== dict) {
      dict = s.lang.dict;
      syncAppLabels(dict);
      store.dispatch(relabelBuiltinApps());
    }
    if (s.apps.custom !== custom) {
      custom = s.apps.custom;
      syncCustomAppRegistry(custom);
    }
    const nextLaunchable = selectLaunchableSet(s);
    if (nextLaunchable !== launchable) {
      launchable = nextLaunchable;
      const gone = s.phone.recentApps.filter((app) => !nextLaunchable.has(app));
      if (gone.length > 0) {
        gone.forEach((app) => store.dispatch(removeRecentApp(app)));
        return;
      }
    }
    const id = s.phone.open ? s.phone.activeApp : null;
    const current = id && getCustomApp(id) ? id : null;
    if (current === active) return;
    const previous = active;
    active = current;
    if (previous) notifyCustomAppLifecycle(previous, "close");
    if (!current) return;
    notifyCustomAppLifecycle(current, "open");
    if (!getCustomApp(current)?.ui) {
      active = null;
      store.dispatch(removeRecentApp(current));
    }
  });
}
