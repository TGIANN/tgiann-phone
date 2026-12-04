import { createSelector } from "@reduxjs/toolkit";
import type { RootState } from "@/app/store";
import type { PhoneAppEntry } from "@/types/apps";
import type { AppsState } from "@/store/appsSlice";
import { APPS, BUILTIN_APP_IDS, CORE_APPS } from "@/lib/apps";
import type { HomeAppRegistry } from "@/lib/homeResolve";

const own = <T>(map: Record<string, T>, id: string): T | undefined => (Object.prototype.hasOwnProperty.call(map, id) ? map[id] : undefined);

export function entryOf(apps: Pick<AppsState, "builtin" | "custom">, id: string): PhoneAppEntry | undefined {
  return own(apps.builtin, id) ?? own(apps.custom, id);
}

/** Explicit choice, else the default: built-ins follow defaultInstalled, custom apps are installed when not removable. */
export function isAppInstalled(apps: Pick<AppsState, "builtin" | "custom" | "installedState">, id: string): boolean {
  if (CORE_APPS.includes(id)) return true;
  const explicit = own(apps.installedState, id);
  if (explicit !== undefined) return explicit;
  const builtin = own(apps.builtin, id);
  if (builtin) return builtin.defaultInstalled;
  const custom = own(apps.custom, id);
  return custom ? !custom.removable : false;
}

const isEnabled = (entry: PhoneAppEntry, unavailable: string[]) => entry.enabled && !unavailable.includes(entry.id);

const selectBuiltin = (s: RootState) => s.apps.builtin;
const selectCustom = (s: RootState) => s.apps.custom;
const selectInstalledState = (s: RootState) => s.apps.installedState;
const selectUnavailable = (s: RootState) => s.phone.unavailableApps;

export const selectAppEntry = (id: string) => (s: RootState) => entryOf(s.apps, id);

export const selectIsInstalled = (id: string) => (s: RootState) => isAppInstalled(s.apps, id);

/** Built-ins in registry order, then custom apps by registration time; enabled ones only. */
export const selectAllApps = createSelector([selectBuiltin, selectCustom, selectUnavailable], (builtin, customMap, unavailable): PhoneAppEntry[] => {
  const custom = Object.values(customMap).sort((a, b) => (a.addedAt ?? 0) - (b.addedAt ?? 0));
  return [...BUILTIN_APP_IDS.map((id) => builtin[id]).filter(Boolean), ...custom].filter((e) => isEnabled(e, unavailable));
});

/** Enabled and installed apps: what the home screen, dock, HomeSearch and Settings show. Store items that live inside
 *  another app (Arcade games) are left out: they open through their parent. */
export const selectInstalledApps = createSelector([selectAllApps, selectBuiltin, selectCustom, selectInstalledState], (all, builtin, custom, installedState) =>
  all.filter((e) => !e.parent && isAppInstalled({ builtin, custom, installedState }, e.id))
);

export const selectInstalledIds = createSelector([selectInstalledApps], (list) => list.map((e) => e.id));

/** Ids that can be launched right now (enabled, installed, registered). */
export const selectLaunchableSet = createSelector([selectInstalledIds], (ids) => new Set(ids));

/** Apps that can post notifications: installed apps plus the notification-only identities (TDrop, Job...). */
export const selectNotifAppIds = createSelector([selectInstalledIds], (ids) => [...ids, ...Object.keys(APPS).filter((id) => APPS[id].home !== true)]);

export const selectStoreApps = createSelector([selectAllApps], (all) => all.filter((e) => e.removable && !CORE_APPS.includes(e.id)));

export const selectGameApps = createSelector([selectStoreApps], (list) => list.filter((e) => e.game === true));

/** Home grid view of the registry (see lib/homeResolve). */
export const selectHomeRegistry = createSelector([selectCustom, selectInstalledState, selectLaunchableSet], (custom, installedState, launchable): HomeAppRegistry => ({
  isApp: (id) => launchable.has(id),
  isPending: (id) => own(APPS, id) === undefined && !own(custom, id) && own(installedState, id) !== false,
  customOrder: [...launchable].filter((id) => own(custom, id) !== undefined),
}));
