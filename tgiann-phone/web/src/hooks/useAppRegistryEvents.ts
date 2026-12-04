import { useNuiEvent } from "fivem-nui-react";
import { useAppDispatch } from "@/app/hooks";
import { removeCustomApp, setCustomApps, setInstalledState, upsertCustomApp } from "@/store/appsSlice";
import type { PhoneAppEntry } from "@/types/apps";
import { MOCK_CUSTOM_APPS_SYNC } from "@/dev/mockApps";

/** Custom app registry and install state pushed from Lua. */
export function useAppRegistryEvents() {
  const dispatch = useAppDispatch();

  useNuiEvent<{ apps?: PhoneAppEntry[] }>(
    "customAppsSync",
    (data) => {
      dispatch(setCustomApps(Array.isArray(data?.apps) ? data.apps : []));
    },
    { mockData: MOCK_CUSTOM_APPS_SYNC, mockDelay: 20 }
  );

  useNuiEvent<PhoneAppEntry>("customAppAdded", (entry) => {
    dispatch(upsertCustomApp(entry));
  });

  useNuiEvent<{ id?: string }>("customAppRemoved", (data) => {
    if (typeof data?.id === "string") dispatch(removeCustomApp(data.id));
  });

  useNuiEvent<{ installedState?: Record<string, boolean> }>("appInstallsChanged", (data) => {
    if (data?.installedState) dispatch(setInstalledState(data.installedState));
  });
}
