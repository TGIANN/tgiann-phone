import type { AppDispatch, RootState } from "@/app/store";
import { removeCustomApp, setAppConfig, setInstalledState, upsertCustomApp } from "@/store/appsSlice";
import { isAppInstalled } from "@/store/appsSelectors";
import { addNotification } from "@/store/notifSlice";
import type { AppConfigPayload } from "@/types/apps";
import { MOCK_CUSTOM_APPS } from "@/dev/mockApps";

type DevAction = { label: string; run: (dispatch: AppDispatch, state: RootState) => void };

const toggleInstall = (id: string): DevAction => ({
  label: `Apps: toggle ${id} installed`,
  run: (dispatch, state) => dispatch(setInstalledState({ ...state.apps.installedState, [id]: !isAppInstalled(state.apps, id) })),
});

const toggleEnabled = (id: string): DevAction => ({
  label: `Apps: toggle ${id} enabled`,
  run: (dispatch, state) => {
    const config: AppConfigPayload = {};
    for (const e of Object.values(state.apps.builtin)) {
      config[e.id] = { enabled: e.id === id ? !e.enabled : e.enabled, defaultInstalled: e.defaultInstalled, category: e.category, ageRating: e.ageRating, size: e.size, developer: e.developer, addedAt: e.addedAt };
    }
    dispatch(setAppConfig(config));
  },
});

/** Dev panel buttons for the app registry: install state, server enable flags, resource restarts. */
export const APPS_DEV_ACTIONS: DevAction[] = [
  toggleInstall("notes"),
  toggleInstall("camera"),
  toggleInstall("dev_racing"),
  toggleInstall("dev_garagepro"),
  toggleEnabled("calculator"),
  toggleEnabled("messages"),
  {
    label: "Apps: dev_racing notification",
    run: (dispatch) => dispatch(addNotification({ app: "dev_racing", title: "Race night", message: "Starts in 5 minutes" })),
  },
  {
    label: "Apps: restart dev_racing resource",
    run: (dispatch, state) => {
      const racing = MOCK_CUSTOM_APPS.find((e) => e.id === "dev_racing");
      if (state.apps.custom.dev_racing) dispatch(removeCustomApp("dev_racing"));
      else if (racing) dispatch(upsertCustomApp(racing));
    },
  },
];
