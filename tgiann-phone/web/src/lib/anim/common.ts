import type { AnimTools, AnimPreset } from "@/lib/anim/factory";

export function commonPresets({ tween, spring, springD, dur }: AnimTools) {
  const still = dur(1) !== 1;
  return {
    /** Generic fade-in for small UI pieces. */
    fade: {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0 },
      transition: tween(0.2),
    },
    /** New chat bubble pop-in — only for messages arriving after mount. */
    bubbleIn: {
      initial: { opacity: 0, y: 10, scale: 0.97 },
      animate: { opacity: 1, y: 0, scale: 1 },
      transition: spring(420, 34, 0.18),
    },
    /** RollingNumber digit or separator added/removed after mount: rises in from below, sinks back out. Reduced and off only fade. */
    rollingSlot: still
      ? {
          initial: { opacity: 0 },
          animate: { opacity: 1 },
          exit: { opacity: 0, transition: tween(0.12) },
          transition: tween(0.18),
        }
      : {
          initial: { opacity: 0, y: "0.5em" },
          animate: { opacity: 1, y: "0em" },
          exit: { opacity: 0, y: "0.5em", transition: tween(0.15) },
          transition: springD(0.35, 0, 0.18),
        },
  } satisfies Record<string, AnimPreset>;
}
