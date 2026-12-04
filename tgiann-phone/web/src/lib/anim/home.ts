import type { TargetAndTransition } from "motion/react";
import type { AnimTools, AnimPreset } from "@/lib/anim/factory";

export function homePresets({ tween, spring, dur }: AnimTools) {
  return {
    /**
     * Home layer, kept mounted under the lock screen. TRANSFORM-ONLY enter:
     * home carries backdrop-blur children (widgets, dock), an opacity enter
     * would kill their blur until it settles. `parked` is the enter start
     * pose, set instantly while hidden; `leaving` ends back on it.
     */
    homeLayer: {
      parked: { scale: 0.92, y: "3%", opacity: 1, transition: { duration: 0 } },
      shown: {
        scale: 1,
        y: "0%",
        opacity: 1,
        transition: spring(380, 32, 0.25),
      },
      leaving: {
        opacity: 0,
        scale: 1.05,
        transition: tween(0.15),
        transitionEnd: { scale: 0.92, y: "3%", opacity: 1 },
      },
    },
    /** Content group behind the open app switcher: scales inward so the
     *  wallpaper peeks around it. TRANSFORM-ONLY — a
     *  filter here would permanently break backdrop-blur children in old CEF;
     *  the blur lives on the switcher backdrop instead. */
    switcherShrink: {
      // borderRadius repaints every frame in old CEF: it jumps at the start while scale carries the motion
      open: {
        scale: 0.94,
        borderRadius: "calc(var(--u) * 24)",
        transition: { ...spring(380, 34, 0.2), borderRadius: { duration: 0 } },
      },
      closed: {
        scale: 1,
        borderRadius: "calc(var(--u) * 48.95)",
        transition: { ...spring(380, 34, 0.2), borderRadius: { duration: 0 } },
      },
    },
    /** App switcher card flung up to close the app. `distance` in px: the drag already moved the card in px, so no unit conversion (and no measuring) happens. */
    switcherKill: (distance: number): TargetAndTransition => ({
      y: distance,
      opacity: 0,
      transition: { duration: dur(0.2) },
    }),
    /** Status bar hides while the app switcher is open. */
    switcherStatusBar: {
      open: { opacity: 0, transition: tween(0.12) },
      closed: { opacity: 1, transition: tween(0.2) },
    },
  } satisfies Record<
    string,
    | AnimPreset
    | Record<string, object>
    | ((distance: number) => TargetAndTransition)
  >;
}
