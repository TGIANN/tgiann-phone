import { useEffect, useSyncExternalStore } from "react";
import { useAppDispatch } from "@/app/hooks";
import { setStoreBoot, upsertCustomApp } from "@/store/appsSlice";
import { useIsAppPreview } from "@/lib/appPreview";
import { appMarketApi } from "@/components/apps/appmarket/appMarketApi";
import { MOCK_CUSTOM_STORE_APPS } from "@/dev/mockAppMarket";
import type { AppDispatch } from "@/app/store";

interface BootState {
  loaded: boolean;
  reviewsEnabled: boolean;
  reviewMaxLength: number;
}

let boot: BootState = { loaded: false, reviewsEnabled: true, reviewMaxLength: 200 };
const listeners = new Set<() => void>();

function setBoot(patch: Partial<BootState>) {
  boot = { ...boot, ...patch };
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export function useStoreBoot(): BootState {
  return useSyncExternalStore(subscribe, () => boot);
}

/** Pulls stats, install choices, purchases and own reviews from the server. */
export async function refreshStore(dispatch: AppDispatch) {
  const res = await appMarketApi.boot().catch(() => undefined);
  if (!res) return;
  dispatch(setStoreBoot(res));
  setBoot({ loaded: true, reviewsEnabled: res.config?.reviewsEnabled !== false, reviewMaxLength: res.config?.reviewMaxLength ?? 200 });
}

/** Boots the store once per open. */
export function useAppMarketBoot() {
  const dispatch = useAppDispatch();
  const preview = useIsAppPreview();

  useEffect(() => {
    if (preview) return;
    if (__PHONE_MOCK__) MOCK_CUSTOM_STORE_APPS.forEach((app) => dispatch(upsertCustomApp(app)));
    void refreshStore(dispatch);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preview]);
}
