import type { TargetAndTransition, Transition } from "motion/react";
import type { AnimTools, AnimPreset } from "@/lib/anim/factory";

export function notificationPresets({ tween, spring }: AnimTools) {
  return {
    /**
     * Notification card enter. TRANSFORM-ONLY while entering (cards use
     * backdrop-blur, animated opacity would kill the blur until it settles).
     * Swipe-dismiss slide-out is driven manually by the card (direction-aware);
     * exit here only covers non-swipe removals (clear/set).
     * Also used by the app switcher cards.
     */
    notifCard: {
      initial: { y: "-40%", scale: 0.9, x: 0, opacity: 1 },
      animate: { y: "0%", scale: 1, x: 0, transition: spring(360, 30, 0.3) },
      exit: { opacity: 0, scale: 0.95, transition: tween(0.12) },
    },
    /** Direction-aware slide-out target for a swiped notification card. */
    notifDismiss: (direction: 1 | -1): TargetAndTransition => ({
      x: `${direction * 130}%`,
      transition: tween(0.2),
    }),
  } satisfies Record<
    string,
    | AnimPreset
    | Transition
    | TargetAndTransition
    | ((direction: 1 | -1) => TargetAndTransition)
  >;
}
