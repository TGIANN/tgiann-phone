import { useSyncExternalStore } from "react";

/* Ring / Silent indicator the pulse flashes for a moment when Do Not
   Disturb is switched by the player (not when settings load). */

const SHOW_MS = 2200;

export interface SilentFlash {
  id: number;
  silent: boolean;
}

let current: SilentFlash | null = null;
let nextId = 0;
let hideTimer: number | null = null;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((fn) => fn());

export function flashSilent(silent: boolean) {
  nextId += 1;
  current = { id: nextId, silent };
  if (hideTimer !== null) window.clearTimeout(hideTimer);
  hideTimer = window.setTimeout(() => {
    hideTimer = null;
    current = null;
    emit();
  }, SHOW_MS);
  emit();
}

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};

export function useSilentFlash(): SilentFlash | null {
  return useSyncExternalStore(subscribe, () => current);
}
