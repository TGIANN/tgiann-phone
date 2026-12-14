import type { AnimTools } from "@/lib/anim/factory";

/** Clock: tab swaps crossfade in place, wheels settle on a velocity-keeping spring. */
export function clockPresets({ tween, springD, springV }: AnimTools) {
  return {
    clockTab: {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0, transition: tween(0.1) },
      transition: tween(0.16),
    },
    /** Picker column coming to rest on a value after a wheel tick, click or drag release. */
    clockWheel: springV(0.35, 0, 0.14),
    /** Edit mode controls sliding in beside list cards. */
    clockEdit: springD(0.3, 0, 0.16),
    /** Running timer / stopwatch dial swapping with the picker. */
    clockSwap: {
      initial: { opacity: 0, scale: 0.94 },
      animate: { opacity: 1, scale: 1 },
      exit: { opacity: 0, scale: 0.96, transition: tween(0.12) },
      transition: springD(0.4, 0, 0.2),
    },
  };
}
