import { useSyncExternalStore } from "react";

export type HealthTab = "summary" | "awards" | "board";

interface HealthNav {
  tab: HealthTab;
  /** Award whose sheet is open. */
  award: string | null;
}

let state: HealthNav = { tab: "summary", award: null };
const listeners = new Set<() => void>();

function set(patch: Partial<HealthNav>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export function useHealthNav<T>(select: (s: HealthNav) => T): T {
  return useSyncExternalStore(subscribe, () => select(state));
}

export const setHealthTab = (tab: HealthTab) => set({ tab });
export const openAward = (award: string | null) => set({ award });

/** An award notification: the Awards tab with that award's sheet up. */
export function openHealthAward(award: string | undefined) {
  set({ tab: "awards", award: award ?? null });
}
