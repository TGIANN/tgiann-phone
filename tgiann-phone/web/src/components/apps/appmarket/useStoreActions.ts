import { useSyncExternalStore } from "react";
import { fetchNui } from "@/lib/nui";
import { useStore } from "react-redux";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import type { RootState } from "@/app/store";
import { useLang } from "@/hooks/useLang";
import { addNotification } from "@/store/notifSlice";
import { openApp, setLaunchOrigin } from "@/store/phoneSlice";
import { addPurchase, setInstalledState } from "@/store/appsSlice";
import { selectIsInstalled } from "@/store/appsSelectors";
import { notifyCustomAppLifecycle } from "@/lib/customApps";
import { appMarketApi } from "@/components/apps/appmarket/appMarketApi";
import { refreshStore } from "@/components/apps/appmarket/useAppMarketBoot";
import type { PhoneAppEntry } from "@/types/apps";

export interface InstallProgress {
  startedAt: number;
  duration: number;
}

interface FlowState {
  progress: Record<string, InstallProgress>;
  confirmBuy: string | null;
  confirmRemove: string | null;
}

let flow: FlowState = { progress: {}, confirmBuy: null, confirmRemove: null };
const listeners = new Set<() => void>();

function setFlow(patch: Partial<FlowState>) {
  flow = { ...flow, ...patch };
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export function useInstallFlow(): FlowState {
  return useSyncExternalStore(subscribe, () => flow);
}

export type InstallState = "open" | "progress" | "buy" | "get";

/** What the install button of `app` shows right now. */
export function useInstallState(app: PhoneAppEntry): InstallState {
  const installed = useAppSelector(selectIsInstalled(app.id));
  const purchased = useAppSelector((s) => s.apps.purchased.includes(app.id));
  const progress = useInstallFlow().progress[app.id];
  if (progress) return "progress";
  if (installed) return "open";
  return (app.price ?? 0) > 0 && !purchased ? "buy" : "get";
}

/** Players who installed or bought the app may rate it. */
export function useCanRate(id: string): boolean {
  const installed = useAppSelector(selectIsInstalled(id));
  const purchased = useAppSelector((s) => s.apps.purchased.includes(id));
  return installed || purchased;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const isCustom = (app: PhoneAppEntry) => app.source !== "builtin";

/** Install (with the fake download), buy confirmation, open and uninstall of store apps. */
export function useStoreActions() {
  const dispatch = useAppDispatch();
  const store = useStore<RootState>();
  const lang = useLang();

  const toast = (key: string) => dispatch(addNotification({ app: "appmarket", title: lang("UI_APPMARKET_TITLE"), message: key.startsWith("UI_") ? lang(key) : key }));

  const install = async (app: PhoneAppEntry) => {
    if (flow.progress[app.id]) return;
    const duration = 1000 + Math.round(Math.random() * 2000);
    setFlow({ progress: { ...flow.progress, [app.id]: { startedAt: Date.now(), duration } } });
    const [res] = await Promise.all([appMarketApi.install(app.id, app.price ?? 0).catch(() => undefined), wait(duration)]);
    const rest = { ...flow.progress };
    delete rest[app.id];
    setFlow({ progress: rest });
    if (!res?.ok) {
      toast(res?.error ?? "UI_APPMARKET_ERR_FAILED");
      return;
    }
    dispatch(setInstalledState(res.installedState));
    if (res.charged) dispatch(addPurchase(app.id));
    void refreshStore(dispatch);
    if (isCustom(app)) notifyCustomAppLifecycle(app.id, "install");
  };

  const get = (app: PhoneAppEntry) => {
    const s = store.getState();
    if (selectIsInstalled(app.id)(s)) return open(app.id);
    if ((app.price ?? 0) > 0 && !s.apps.purchased.includes(app.id)) setFlow({ confirmBuy: app.id });
    else void install(app);
  };

  const open = (id: string) => {
    // A game of Arcade opens Arcade
    const target = store.getState().apps.custom[id]?.parent ?? id;
    dispatch(setLaunchOrigin(null));
    dispatch(openApp(target));
    fetchNui("appOpened", { app: target }).catch(() => {});
  };

  const uninstall = async (app: PhoneAppEntry) => {
    const res = await appMarketApi.uninstall(app.id).catch(() => undefined);
    if (!res?.ok) {
      toast(res?.error ?? "UI_APPMARKET_ERR_FAILED");
      return;
    }
    dispatch(setInstalledState(res.installedState));
    if (isCustom(app)) notifyCustomAppLifecycle(app.id, "uninstall");
  };

  return {
    toast,
    get,
    install,
    open,
    uninstall,
    askRemove: (id: string) => setFlow({ confirmRemove: id }),
    closeConfirm: () => setFlow({ confirmBuy: null, confirmRemove: null }),
  };
}
