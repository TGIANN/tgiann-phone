import { useSyncExternalStore } from "react";
import { useNuiEvent } from "fivem-nui-react";

/** Cell signal from Lua (config.signal): off = always full bars. */
export interface SignalState {
  active: boolean;
  bars: number;
}

/** Apps that work with no signal; every other app (custom apps too) needs the internet. */
const OFFLINE_APPS = new Set([
  "phone", "messages", "contacts", "voice", "notes", "gallery", "camera", "settings", "clock", "calculator", "calendar", "health", "tdrop",
]);

let state: SignalState = { active: false, bars: 4 };
const listeners = new Set<() => void>();

function setSignal(next: SignalState) {
  state = next;
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** Lua "signal" pushes (client/signal.lua). Mounted once in App. */
export function useSignalEvents() {
  useNuiEvent<SignalState>("signal", (data) => {
    if (!data) return;
    setSignal({ active: data.active === true, bars: typeof data.bars === "number" ? data.bars : 4 });
  });
}

export function useSignal(): SignalState {
  return useSyncExternalStore(subscribe, () => state);
}

/** The app can not open right now: no signal and it needs the internet. */
export function useNoServiceFor(appId: string): boolean {
  const signal = useSignal();
  return signal.active && signal.bars <= 0 && !OFFLINE_APPS.has(appId);
}
