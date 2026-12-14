import type { AnimTools, AnimPreset } from "@/lib/anim/factory";

/** Phone store page (game-wide, vh units): inventory shop entry recipe, dialogs pop from their spot. */
export function shopPresets({ tween, springD }: AnimTools) {
  return {
    shopScrim: {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0 },
      transition: tween(0.2),
    },
    shopPanel: {
      initial: { opacity: 0, y: "0.8vh" },
      animate: { opacity: 1, y: "0vh" },
      exit: { opacity: 0, y: "0.6vh", transition: tween(0.16) },
      transition: springD(0.45, 0, 0.25),
    },
    shopDialog: {
      initial: { opacity: 0, scale: 0.96, y: "0.8vh" },
      animate: { opacity: 1, scale: 1, y: "0vh" },
      exit: { opacity: 0, scale: 0.98, y: "0.6vh", transition: tween(0.14) },
      transition: springD(0.3, 0, 0.2),
    },
  } satisfies Record<string, AnimPreset>;
}
