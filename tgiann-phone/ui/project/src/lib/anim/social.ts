import type { InertiaOptions } from "motion/react";
import type { AnimTools, AnimPreset } from "@/lib/anim/factory";

/** Social apps (Kiwitter...): tab crossfade, edge drawer, compose FAB, like pop, selection thumbs, new posts pill, poll bars.
 *  Reduced and off drop every slide and scale: pieces fade (reduced) or appear at once (off). */
export function socialPresets({ tween, springD, springV, dur }: AnimTools) {
  const still = dur(1) !== 1;
  const pop = springD(0.35, 0.15, 0.18);
  const fadeIn = {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0, transition: tween(0.12) },
    transition: tween(0.18),
  };
  const snapBack = dur(1) < 1 ? 0.25 : 0.4;

  return {
    /** Tab switch: short opacity crossfade, never a slide. */
    socialTab: {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0, transition: { duration: 0 } },
      transition: tween(0.18),
    },
    /** Side drawer: slides in from the left edge and leaves the same way; the close spring keeps a drag's release velocity. */
    socialDrawer: still
      ? fadeIn
      : {
          initial: { x: "-100%" },
          animate: { x: "0%" },
          exit: { x: "-100%", transition: springV(0.4, 0, 0.22) },
          transition: springD(0.45, 0, 0.28),
        },
    /** Drawer snap-back after a drag that did not close it (`dragTransition`): critically damped, instant when motion is off. */
    socialDrawerDrag: (dur(1) === 0
      ? { bounceStiffness: 1_000_000, bounceDamping: 10_000_000 }
      : {
          bounceStiffness: ((2 * Math.PI) / snapBack) ** 2,
          bounceDamping: (4 * Math.PI) / snapBack,
        }) as InertiaOptions,
    /** Floating compose button: pops out of its own center. */
    socialFab: still
      ? fadeIn
      : {
          initial: { opacity: 0, scale: 0.6 },
          animate: { opacity: 1, scale: 1 },
          exit: { opacity: 0, scale: 0.8, transition: tween(0.14) },
          transition: pop,
        },
    /** Like/repost/bookmark turning on: the glyph remounts and pops. */
    socialLike: still
      ? {
          initial: { opacity: 0.4 },
          animate: { opacity: 1 },
          transition: tween(0.15),
        }
      : {
          initial: { scale: 0.5 },
          animate: { scale: 1 },
          transition: springD(0.35, 0.2, 0.15),
        },
    /** Selection thumbs (tab bar marker, segmented pill, underline) and rolling counts: critically damped, no overshoot. */
    socialThumb: {
      transition: springD(0.35, 0, 0.18),
    },
    /** "Show new posts" / "jump to latest" pill: pops out of its own center. */
    socialPill: still
      ? fadeIn
      : {
          initial: { opacity: 0, scale: 0.6 },
          animate: { opacity: 1, scale: 1 },
          exit: { opacity: 0, scale: 0.8, transition: tween(0.14) },
          transition: pop,
        },
    /** Poll result bar: a full-width bar sliding in from the left edge; the caller sets `animate={{ x: pct - 100 + "%" }}`. */
    socialPollBar: {
      initial: { x: "-100%" },
      transition: springD(0.5, 0, 0.25),
    },
  } satisfies Record<string, AnimPreset | InertiaOptions>;
}
