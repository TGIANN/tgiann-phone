import { useSyncExternalStore } from "react";
import type { VolumeKey } from "@/store/settingsTypes";

/* The slim volume slider that slides out beside the volume buttons. */

const SHOW_MS = 1600;

export interface VolumeHud {
  key: VolumeKey;
  value: number;
  /** Pushed past the end: 1 = up at max, -1 = down at zero, 0 = moved. */
  bump: number;
  /** Changes on every press, so a repeated bump replays. */
  pressId: number;
}

let current: VolumeHud | null = null;
let pressId = 0;
let hideTimer: number | null = null;
let held = false;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((fn) => fn());

function armHide() {
  if (hideTimer !== null) window.clearTimeout(hideTimer);
  hideTimer = held
    ? null
    : window.setTimeout(() => {
        hideTimer = null;
        current = null;
        emit();
      }, SHOW_MS);
}

export function showVolume(key: VolumeKey, value: number, bump = 0) {
  pressId += 1;
  current = { key, value, bump, pressId };
  armHide();
  emit();
}

/** Pointer over or dragging the slider: it stays out until let go. */
export function holdVolumeHud(on: boolean) {
  held = on;
  if (current) armHide();
}

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};

export function useVolumeHud(): VolumeHud | null {
  return useSyncExternalStore(subscribe, () => current);
}
