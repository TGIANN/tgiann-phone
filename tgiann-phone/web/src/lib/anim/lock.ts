import type { MotionProps } from "motion/react";
import type { AnimTools, AnimPreset } from "@/lib/anim/factory";
import type { LockState } from "@/store/phoneSlice";

export function lockPresets({ tween, spring }: AnimTools) {
  return {
    /** Home (or any app root) appearing after unlock — zooms in from slightly small. */
    unlockEnter: {
      initial: { opacity: 0, scale: 0.92 },
      animate: { opacity: 1, scale: 1 },
      exit: { opacity: 0, transition: tween(0.15) },
      transition: spring(380, 32, 0.25),
    },
    /**
     * Lock screen CONTENT (clock, buttons) — the wallpaper canvas below never moves.
     * TRANSFORM-ONLY enter: lock content carries backdrop-blur children
     * (notification cards, buttons) — an opacity enter would kill their
     * blur until it settles (visible when cancelling out of the pin sheet).
     * Needs `custom={lockState}` on both AnimatePresence and the motion element.
     */
    lockContent: {
      variants: {
        enter: { y: "-4%", opacity: 1, scale: 1 },
        center: {
          opacity: 1,
          y: "0%",
          scale: 1,
          transition: spring(340, 34, 0.3),
        },
        exit: (target: LockState) =>
          target === "pin"
            ? { opacity: 0, y: "-4%", transition: tween(0.2) }
            : { opacity: 0, scale: 1.08, transition: tween(0.2) },
      },
      initial: "enter",
      animate: "center",
      exit: "exit",
    } satisfies MotionProps,
    /**
     * Pin screen CONTENT sliding up over the static wallpaper.
     * TRANSFORM-ONLY while sliding: an animated ancestor opacity breaks
     * backdrop-filter children (keypad blur) until the animation settles.
     * Cancel: slides back down. Unlocking: joins the zoom-out.
     * Needs `custom={lockState}` on both AnimatePresence and the motion element.
     */
    pinContent: {
      variants: {
        enter: { y: "100%", scale: 1, opacity: 1 },
        center: {
          y: "0%",
          scale: 1,
          opacity: 1,
          transition: spring(340, 34, 0.3),
        },
        exit: (target: LockState) =>
          target === "locked"
            ? { y: "100%", transition: tween(0.25) }
            : { opacity: 0, scale: 1.08, transition: tween(0.2) },
      },
      initial: "enter",
      animate: "center",
      exit: "exit",
    } satisfies MotionProps,
  } satisfies Record<string, AnimPreset | MotionProps>;
}
