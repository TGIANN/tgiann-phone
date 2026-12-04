import type {
  InertiaOptions,
  TargetAndTransition,
  Transition,
} from "motion/react";
import type { AnimTools, AnimPreset } from "@/lib/anim/factory";

/** How far the screen underneath a pushed one slides away (UINavigationController parallax). */
export const NAV_PARALLAX = "-33%";
/** Dim over the screen underneath a pushed one. */
export const NAV_DIM = 0.1;
/** Presenting screen behind a full-height modal (UISheetPresentationController large detent). */
export const MODAL_BEHIND_SCALE = 0.92;
export const MODAL_BEHIND_Y = "calc(var(--u) * 10)";
export const MODAL_BEHIND_DIM = 0.15;

/**
 * system transitions (UIKit / SwiftUI defaults, TGI Glass era).
 * Springs use the response/bounce model: `smooth` = 0.5 s, bounce 0
 * (UIKit default: push, sheet, modal); `menu` = 0.35 s, bounce 0.2 (menus,
 * chips); `alert` = 0.3 s, bounce 0.
 */
export function systemPresets({ tween, glide, dur }: AnimTools) {
  // Full-screen moves are compositor tweens (glide + literal transform): they keep their frame rate while other NUIs load the main thread
  const smooth = glide(0.5, 0, 0.3);
  const push = glide(0.45, 0, 0.3);
  const snappy = glide(0.35, 0.2, 0.2);
  const quick = glide(0.3, 0, 0.18);

  return {
    /** Navigation push (list row → detail): the new screen slides in from the right edge. */
    navPush: {
      initial: { transform: "translateX(100%)" },
      animate: { transform: "translateX(0%)" },
      exit: { transform: "translateX(100%)" },
      transition: push,
    },
    /** The screen underneath a push: parallax to the left, comes back on pop. */
    navBehind: {
      covered: {
        transform: `translateX(${NAV_PARALLAX})`,
        transition: push,
      } as TargetAndTransition,
      top: {
        transform: "translateX(0%)",
        transition: push,
      } as TargetAndTransition,
    },
    /** Full-height modal (editor, composer): covers vertically from the bottom. */
    modalCover: {
      initial: { transform: "translateY(100%)" },
      animate: { transform: "translateY(0%)" },
      exit: { transform: "translateY(100%)" },
      transition: smooth,
    },
    /** The presenting screen behind a full-height modal: scales back, rounds and dims. */
    modalBehind: {
      // radius jumps (repaint per frame otherwise), scale + y carry the motion
      covered: {
        transform: `translateY(${MODAL_BEHIND_Y}) scale(${MODAL_BEHIND_SCALE})`,
        borderRadius: "calc(var(--u) * 10)",
        transition: { ...smooth, borderRadius: { duration: 0 } },
      } as TargetAndTransition,
      top: {
        transform: "translateY(calc(var(--u) * 0)) scale(1)",
        borderRadius: "calc(var(--u) * 0)",
        transition: {
          ...smooth,
          borderRadius: { duration: 0, delay: dur(0.3) },
        },
      } as TargetAndTransition,
    },
    /** Bottom sheet (medium detent): rises from the bottom, no bounce; the scrim fades separately. */
    sheetUp: {
      initial: { transform: "translateY(100%)" },
      animate: { transform: "translateY(0%)" },
      exit: { transform: "translateY(100%)" },
      transition: smooth,
    },
    /** Scrim behind sheets, alerts and menus. */
    scrim: {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0, transition: tween(0.2) },
      transition: tween(0.25),
    },
    /** Alert: pops in slightly larger and settles, leaves with a plain fade. */
    alertPop: {
      initial: { opacity: 0, transform: "scale(1.2)" },
      animate: { opacity: 1, transform: "scale(1)" },
      exit: { opacity: 0, transform: "scale(1)", transition: tween(0.15) },
      transition: quick,
    },
    /** Menu / popover / context panel: grows out of its anchor (set transformOrigin on the element). */
    menuPop: {
      initial: { opacity: 0, transform: "scale(0.9)" },
      animate: { opacity: 1, transform: "scale(1)" },
      exit: { opacity: 0, transform: "scale(0.95)", transition: tween(0.12) },
      transition: snappy,
    },
    /** Same for a frosted panel: transform only, its backdrop blur must stay live while it grows. */
    menuPopGlass: {
      initial: { transform: "scale(0.85)" },
      animate: { transform: "scale(1)" },
      exit: { transform: "scale(0.85)", transition: tween(0.12) },
      transition: snappy,
    },
    /** Pan released without dismissing (sheet, drawer, swipe card): coasts on the release velocity, then springs back to its rest at 0.
     *  Same inertia as Motion's own drag release; `bounce` overrides the spring of the way back. */
    dragRelease: (
      velocity: number,
      bounce?: Pick<InertiaOptions, "bounceStiffness" | "bounceDamping">,
    ): Transition => ({
      type: "inertia",
      velocity,
      min: 0,
      max: 0,
      bounceStiffness: 200,
      bounceDamping: 40,
      timeConstant: 750,
      restDelta: 1,
      restSpeed: 10,
      ...bounce,
    }),
    /** Tab bar switch: instant, like UITabBarController. */
    tabSwitch: {
      initial: false,
      animate: { opacity: 1 },
      exit: { opacity: 0, transition: { duration: 0 } },
    },
    /** Small chip / bubble / checkmark arriving. */
    popIn: {
      initial: { opacity: 0, transform: "scale(0.6)" },
      animate: { opacity: 1, transform: "scale(1)" },
      exit: { opacity: 0, transform: "scale(0.6)", transition: tween(0.12) },
      transition: snappy,
    },
    /** Content swap in place (header rows, hint text): plain crossfade. Not for rows that carry frosted controls: use `rowSwap`. */
    crossfade: {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0, transition: tween(0.12) },
      transition: tween(0.2),
    },
    /** Header row swap that keeps backdrop blur alive: transform only, the new row drops in while the old one lifts away. */
    rowSwap: {
      initial: { y: "-40%" },
      animate: { y: "0%" },
      exit: { y: "-40%", transition: tween(0.1) },
      transition: tween(0.18),
    },
  } satisfies Record<
    string,
    | AnimPreset
    | Record<string, TargetAndTransition>
    | ((
        velocity: number,
        bounce?: Pick<InertiaOptions, "bounceStiffness" | "bounceDamping">,
      ) => Transition)
  >;
}
