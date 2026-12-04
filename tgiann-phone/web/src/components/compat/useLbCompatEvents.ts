import { useNuiEvent } from "fivem-nui-react";
import { fetchNui } from "@/lib/nui";
import { fetchPhone } from "@/components/customApp/components";
import { useAppDispatch } from "@/app/hooks";
import store from "@/app/store";
import { goHome, openApp, removeRecentApp, requestUnlock, setPhoneMeta } from "@/store/phoneSlice";
import { APP_SCREENS } from "@/lib/appScreens";
import { selectLaunchableSet } from "@/store/appsSelectors";
import { setLbCompat } from "@/components/compat/lbCompatStore";
import { asList, type LbContextMenuData, type LbPopUpData } from "@/components/compat/lbTypes";

/** Apps hidden by lb-phone SetAppHidden / SetAppInstalled: only these may be shown again by it. */
const compatHidden = new Set<string>();

/** NUI events of the lb-phone compatibility layer (exports["lb-phone"]:OpenApp, SetPopUp...). */
export function useLbCompatEvents() {
  const dispatch = useAppDispatch();

  useNuiEvent<{ app?: string }>("lbOpenApp", (data) => {
    const app = data?.app;
    if (!app || !APP_SCREENS[app] || !selectLaunchableSet(store.getState()).has(app)) return;
    dispatch(openApp(app));
    fetchNui("appOpened", { app }).catch(() => {});
    if (store.getState().phone.lockState !== "unlocked") dispatch(requestUnlock());
  });

  useNuiEvent<{ app?: string; closeCompletely?: boolean }>("lbCloseApp", (data) => {
    const active = store.getState().phone.activeApp;
    if (!active || (data?.app && data.app !== active)) return;
    dispatch(data?.closeCompletely ? removeRecentApp(active) : goHome());
  });

  useNuiEvent<{ app?: string; hidden?: boolean }>("lbSetAppHidden", (data) => {
    const app = data?.app;
    if (!app) return;
    const current = store.getState().phone.unavailableApps;
    if (data.hidden) {
      if (current.includes(app)) return;
      compatHidden.add(app);
      dispatch(setPhoneMeta({ unavailableApps: [...current, app] }));
      if (store.getState().phone.activeApp === app) dispatch(removeRecentApp(app));
      return;
    }
    if (!compatHidden.delete(app)) return;
    dispatch(setPhoneMeta({ unavailableApps: current.filter((id) => id !== app) }));
  });

  useNuiEvent<number | false | null>("lbServiceBars", (bars) => {
    setLbCompat({ serviceBars: typeof bars === "number" ? Math.max(0, Math.min(4, Math.round(bars))) : null });
  });

  useNuiEvent<boolean>("lbHomeIndicator", (show) => {
    setLbCompat({ homeIndicatorHidden: show === false });
  });

  /** Lua side of ShowComponent / SetCameraComponent / SetContactModal: the same phone endpoints custom app pages call. */
  useNuiEvent<{ id?: number; event?: string; data?: unknown }>("lbFetchPhone", (req) => {
    if (typeof req?.id !== "number" || typeof req.event !== "string") return;
    const id = req.id;
    fetchPhone("lb-phone", req.event, req.data)
      .then((result) => fetchNui("lbFetchPhoneResult", { id, result: result ?? null }))
      .catch(() => fetchNui("lbFetchPhoneResult", { id, result: null }));
  });

  useNuiEvent<LbPopUpData | false>("lbPopUp", (data) => {
    if (!data || typeof data.id !== "number") {
      setLbCompat({ popUp: null });
      return;
    }
    setLbCompat({ popUp: { ...data, inputs: asList(data.inputs), buttons: asList(data.buttons) } });
  });

  useNuiEvent<LbContextMenuData | false>("lbContextMenu", (data) => {
    if (!data || typeof data.id !== "number") {
      setLbCompat({ menu: null });
      return;
    }
    setLbCompat({ menu: { ...data, buttons: asList(data.buttons) } });
  });
}
