import { useSyncExternalStore } from "react";
import { useNuiEvent } from "fivem-nui-react";

/** Phone battery from Lua (config.battery): off = always full, no colour states. */
export interface BatteryState {
  active: boolean;
  level: number;
  charging: boolean;
}

let state: BatteryState = { active: false, level: 100, charging: false };
const listeners = new Set<() => void>();

export function setBattery(next: Partial<BatteryState>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** Lua "battery" pushes (client/battery.lua). Mounted once in App. */
export function useBatteryEvents() {
  useNuiEvent<BatteryState>("battery", (data) => {
    if (!data) return;
    setBattery({ active: data.active === true, level: typeof data.level === "number" ? data.level : 100, charging: data.charging === true });
  });
}

export function useBattery(): BatteryState {
  return useSyncExternalStore(subscribe, () => state);
}
