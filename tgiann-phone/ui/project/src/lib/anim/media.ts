import type { SpringOptions } from "motion/react";
import type { AnimTools, AnimPreset } from "@/lib/anim/factory";

/** Camera + gallery motion. */
export function mediaPresets({ tween, spring, dur }: AnimTools) {
  // Reduced motion makes the infinite pulse calmer, not faster
  const pulse = dur(1) === 0 ? 0 : dur(1) < 1 ? 1.8 : 1.1;

  return {
    /** Phone tipping into camera landscape — rotation + slide share this spring. */
    phoneTip: {
      transition: spring(230, 26, 0.35),
    },
    /** The panel of the phone swinging on its hinge. */
    phoneFold: {
      duration: dur(0.8),
    },
    /** Camera bottom panel rises when the app opens. */
    cameraPanel: {
      initial: { y: "100%" },
      animate: { y: "0%" },
      transition: spring(420, 40, 0.25),
    },
    /** Camera top controls drop in. */
    cameraTop: {
      initial: { opacity: 0, y: -14 },
      animate: { opacity: 1, y: 0 },
      transition: tween(0.25),
    },
    /** White blink on a photo shot. */
    cameraFlash: {
      initial: { opacity: 0 },
      animate: { opacity: 0.9 },
      exit: { opacity: 0 },
      transition: tween(0.12),
    },
    /** Fresh media popping into the gallery thumb. */
    thumbPop: {
      initial: { scale: 0.4, opacity: 0 },
      animate: { scale: 1, opacity: 1 },
      transition: spring(520, 30, 0.2),
    },
    /** Recording timer breathing — static when motion is off. */
    recPulse: pulse
      ? {
          animate: { opacity: [1, 0.45, 1] },
          transition: { duration: pulse, repeat: Infinity, ease: "easeInOut" },
        }
      : {},
    /** Selection checkmark pop. */
    checkPop: {
      initial: { scale: 0.5, opacity: 0 },
      animate: { scale: 1, opacity: 1 },
      transition: spring(600, 32, 0.15),
    },
    /** Fullscreen viewer zoom level pill fading in beside the image. */
    zoomIndicator: {
      initial: { opacity: 0, scale: 0.92 },
      animate: { opacity: 1, scale: 1 },
      exit: { opacity: 0, scale: 0.92, transition: tween(0.2) },
      transition: spring(520, 36, 0.18),
    },
    /** Wheel / double-click zoom and pan follow (`useSpring`): near critical at full, stiffer and overdamped when reduced. Off jumps. */
    zoomFollow: (dur(1) < 1
      ? { stiffness: 900, damping: 70 }
      : { stiffness: 420, damping: 40 }) as SpringOptions,
  } satisfies Record<string, AnimPreset | SpringOptions>;
}
