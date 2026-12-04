import { useSyncExternalStore } from "react";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";

/* TGI Key feedback in the pulse: the action's glyph in its color while the button is held, then the result
   ("On", "Saved"...) or the "Hold" hint after a short press. */

const SHOW_MS = 1800;

export interface ActionFlash {
  id: number;
  icon: IconDefinition;
  color: string;
  /** Text on the right of the pulse; empty while the button is still held. */
  label: string;
  /** Button is held, the action has not run yet. */
  pending: boolean;
}

let current: ActionFlash | null = null;
let nextId = 0;
let hideTimer: number | null = null;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((fn) => fn());

function clearTimer() {
  if (hideTimer !== null) window.clearTimeout(hideTimer);
  hideTimer = null;
}

/** Shown until flashAction or clearAction replaces it. */
export function holdAction(icon: IconDefinition, color: string) {
  clearTimer();
  nextId += 1;
  current = { id: nextId, icon, color, label: "", pending: true };
  emit();
}

/** Shown for a moment; keeps the same pulse view as the hold so it only changes its contents. */
export function flashAction(icon: IconDefinition, color: string, label: string) {
  clearTimer();
  if (!current) nextId += 1;
  current = { id: nextId, icon, color, label, pending: false };
  hideTimer = window.setTimeout(clearAction, SHOW_MS);
  emit();
}

export function clearAction() {
  clearTimer();
  if (!current) return;
  current = null;
  emit();
}

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};

export function useActionFlash(): ActionFlash | null {
  return useSyncExternalStore(subscribe, () => current);
}
