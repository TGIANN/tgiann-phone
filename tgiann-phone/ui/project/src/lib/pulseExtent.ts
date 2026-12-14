import { useSyncExternalStore } from "react";
import { PULSE_CAPSULE_H, PULSE_TOP } from "@/components/pulseGeometry";

/* How far down the screen the pulse content reaches right now (design
   units from the screen top). The pocket peek lifts the phone exactly this
   far plus a margin, so a notification, a ringing call or a pulse activity is
   fully visible and nothing else is. Each pulse layer reports its own
   bottom while it shows and clears it when it hides. */

/** Bottom of the status band the pulse rests in (nothing expanded). */
export const PULSE_IDLE_BOTTOM_U = PULSE_TOP + PULSE_CAPSULE_H;

const extents = new Map<string, number>();
const listeners = new Set<() => void>();
let current = PULSE_IDLE_BOTTOM_U;

function recompute(shownChanged: boolean) {
  let max = PULSE_IDLE_BOTTOM_U;
  extents.forEach((v) => {
    if (v > max) max = v;
  });
  if (max === current && !shownChanged) return;
  current = max;
  listeners.forEach((fn) => fn());
}

/** Reports (or clears with null) the bottom edge of one pulse layer. */
export function setPulseExtent(key: string, bottomU: number | null) {
  const wasShown = extents.has(key);
  if (bottomU === null) extents.delete(key);
  else extents.set(key, bottomU);
  recompute(wasShown !== extents.has(key));
}

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};

/** Lowest visible pulse edge in design units. */
export function usePulseExtent(): number {
  return useSyncExternalStore(subscribe, () => current);
}

/** Whether one pulse layer ("banner", "call", "live") is showing right now. */
export function usePulseLayerShown(key: string): boolean {
  "use no memo";
  return useSyncExternalStore(subscribe, () => extents.has(key));
}
