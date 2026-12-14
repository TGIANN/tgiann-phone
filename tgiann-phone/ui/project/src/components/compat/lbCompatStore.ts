import { useSyncExternalStore } from "react";
import type { LbContextMenuData, LbPopUpData } from "@/components/compat/lbTypes";

/**
 * lb-phone popup / context menu requests. They arrive at the always-mounted App
 * but render inside the phone screen, which remounts between sessions, so the
 * state lives here instead of in either component.
 */
interface LbCompatState {
  popUp: LbPopUpData | null;
  menu: LbContextMenuData | null;
  /** SetServiceBars: fixed signal bars (0-4), null = the phone's own. */
  serviceBars: number | null;
  /** ToggleHomeIndicator(false) */
  homeIndicatorHidden: boolean;
}

let state: LbCompatState = { popUp: null, menu: null, serviceBars: null, homeIndicatorHidden: false };
const listeners = new Set<() => void>();

export function setLbCompat(patch: Partial<LbCompatState>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export function useLbCompatState(): LbCompatState {
  return useSyncExternalStore(subscribe, () => state);
}
