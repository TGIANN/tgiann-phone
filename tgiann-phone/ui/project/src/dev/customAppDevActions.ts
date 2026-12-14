import type { AppDispatch, RootState } from "@/app/store";
import { setInstalledState, upsertCustomApp } from "@/store/appsSlice";
import { openApp, requestUnlock } from "@/store/phoneSlice";
import type { PhoneAppEntry } from "@/types/apps";

type DevAction = { label: string; run: (dispatch: AppDispatch, state: RootState) => void };

const fixture = (id: string, label: string, extra: Partial<PhoneAppEntry>): PhoneAppEntry => ({
  id,
  label,
  source: "custom",
  description: "Host test app: exercises every LB bridge feature.",
  developer: "Dev",
  // Same-origin LB-style test app, served by the Vite dev server only
  ui: `${window.location.origin}/src/dev/customAppFixture/index.html`,
  resourceName: id,
  removable: true,
  enabled: true,
  defaultInstalled: true,
  addedAt: Date.now(),
  ...extra,
});

const fixtures = () => [fixture("dev_fixture", "LB Fixture", { fixBlur: true }), fixture("dev_fixture_wide", "LB Wide", { landscape: true })];

const post = (message: unknown, id: string) => window.postMessage({ action: "customAppMessage", data: { id, message } }, "*");

/** Dev panel buttons for the custom app host (iframe bridge, messages, landscape). */
export const CUSTOM_APP_DEV_ACTIONS: DevAction[] = [
  {
    label: "Custom: open LB fixture",
    run: (dispatch, state) => {
      fixtures().forEach((entry) => dispatch(upsertCustomApp(entry)));
      dispatch(setInstalledState({ ...state.apps.installedState, dev_fixture: true, dev_fixture_wide: true }));
      if (state.phone.lockState !== "unlocked") dispatch(requestUnlock());
      dispatch(openApp("dev_fixture"));
    },
  },
  {
    label: "Custom: open landscape fixture",
    run: (dispatch, state) => {
      fixtures().forEach((entry) => dispatch(upsertCustomApp(entry)));
      if (state.phone.lockState !== "unlocked") dispatch(requestUnlock());
      dispatch(openApp("dev_fixture_wide"));
    },
  },
  { label: "Custom: message (action)", run: () => post({ action: "ping", data: { at: Date.now() } }, "dev_fixture") },
  { label: "Custom: message to any (type)", run: () => post({ type: "updateDirection", direction: "NW" }, "any") },
];
