import type { AnimTools, AnimPreset } from "@/lib/anim/factory";

export function callsPresets({ tween, spring }: AnimTools) {
  return {
    /** Keypad FAB pops away while the sheet is open. */
    callFab: {
      initial: { scale: 0.6, opacity: 0 },
      animate: { scale: 1, opacity: 1 },
      exit: { scale: 0.6, opacity: 0 },
      transition: tween(0.15),
    },
    /** Full-screen call layer rising over whatever is on screen. */
    callScreen: {
      initial: { opacity: 0, scale: 1.04 },
      animate: { opacity: 1, scale: 1 },
      exit: { opacity: 0, scale: 0.98, transition: tween(0.18) },
      transition: tween(0.25),
    },
    /** All/Missed segmented pill slide (transition only, x is dynamic). */
    callFilterSlide: {
      transition: spring(420, 36, 0.15),
    },
  } satisfies Record<string, AnimPreset>;
}
