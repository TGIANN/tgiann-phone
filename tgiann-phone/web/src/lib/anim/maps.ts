import type { MotionProps, Variants } from "motion/react";
import type { AnimTools, AnimPreset } from "@/lib/anim/factory";

/**
 * Maps motion: cards rise from the bottom edge they rest on, the small place card grows out of its
 * bottom-left corner, top controls drop in from the top, the route screen crossfades over the map.
 * Transform + opacity only, springs without bounce, every exit runs the entry path back.
 */
export function mapsPresets({ tween, springD, dur }: AnimTools) {
  const smooth = springD(0.42, 0, 0.22);
  const quick = springD(0.3, 0, 0.18);

  // Saved / Places pane: the new pane comes in from the side of its segment, the old one leaves the other way (custom = +1 / -1)
  const pane: Variants =
    dur(1) !== 1
      ? {
          enter: { opacity: 0 },
          center: { opacity: 1, transition: tween(0.16) },
          leave: { opacity: 0, transition: tween(0.1) },
        }
      : {
          enter: (dir: number) => ({
            opacity: 0,
            x: `calc(var(--u) * ${dir * 36})`,
          }),
          center: { opacity: 1, x: "calc(var(--u) * 0)", transition: quick },
          leave: (dir: number) => ({
            opacity: 0,
            x: `calc(var(--u) * ${dir * -36})`,
            transition: tween(0.14),
          }),
        };

  return {
    /** Place card / route bar resting on the bottom edge. */
    mapsCard: {
      initial: { opacity: 0, y: "calc(var(--u) * 48)" },
      animate: { opacity: 1, y: "calc(var(--u) * 0)" },
      exit: { opacity: 0, y: "calc(var(--u) * 48)", transition: tween(0.16) },
      transition: smooth,
    } satisfies AnimPreset,
    /** Small preview card over the map (transformOrigin bottom left). */
    mapsPreview: {
      initial: { opacity: 0, scale: 0.9 },
      animate: { opacity: 1, scale: 1 },
      exit: { opacity: 0, scale: 0.94, transition: tween(0.12) },
      transition: quick,
    } satisfies AnimPreset,
    /** Top chrome (search bar, back button, turn banner). */
    mapsTop: {
      initial: { opacity: 0, y: "calc(var(--u) * -16)" },
      animate: { opacity: 1, y: "calc(var(--u) * 0)" },
      exit: { opacity: 0, y: "calc(var(--u) * -16)", transition: tween(0.12) },
      transition: quick,
    } satisfies AnimPreset,
    /** Search results under the search bar. */
    mapsResults: {
      initial: { opacity: 0, y: "calc(var(--u) * -8)" },
      animate: { opacity: 1, y: "calc(var(--u) * 0)" },
      exit: { opacity: 0, y: "calc(var(--u) * -8)", transition: tween(0.12) },
      transition: quick,
    } satisfies AnimPreset,
    /** Solid search screen behind the search bar. */
    mapsSearchBg: {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0, transition: tween(0.14) },
      transition: tween(0.18),
    } satisfies AnimPreset,
    /** Round control swapping in place (settings button and the search close button). */
    mapsSwap: {
      initial: { opacity: 0, scale: 0.6 },
      animate: { opacity: 1, scale: 1 },
      exit: { opacity: 0, scale: 0.6, transition: tween(0.1) },
      transition: quick,
    } satisfies AnimPreset,
    /** Rows of a pane that just came in: rise a little and fade in; the caller staggers the first few. */
    mapsRow: {
      initial: { opacity: 0, y: "calc(var(--u) * 10)" },
      animate: { opacity: 1, y: "calc(var(--u) * 0)" },
      transition: quick,
    } satisfies AnimPreset,
    /** Row stagger step, seconds. */
    mapsRowStagger: dur(0.03),
    /** Saved / Places pane swap. Needs `custom={direction}` on AnimatePresence and the pane. */
    mapsPane: {
      variants: pane,
      initial: "enter",
      animate: "center",
      exit: "leave",
    } satisfies MotionProps,
  };
}
