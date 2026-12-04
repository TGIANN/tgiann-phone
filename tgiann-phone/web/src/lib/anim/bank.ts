import type { AnimTools, AnimPreset } from "@/lib/anim/factory";

/**
 * Bank app motion, mapped to behaviour:
 * tab content crossfades without sliding, content does not stagger in on mount, only rows inserted
 * later animate, selection pills slide with `.snappy`, values swap with a blur replace.
 */
export function bankPresets({ tween, springD, springV }: AnimTools) {
  const snappy = springD(0.4, 0.15, 0.18);

  return {
    /** Tab switch: UIKit swaps instantly; the accepted stand-in is a short opacity crossfade, never a slide. */
    bankTab: {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0, transition: { duration: 0 } },
      transition: tween(0.18),
    },
    /** Row inserted after mount (new movement, request): fades in from just above, like a table insert. */
    bankRow: {
      initial: { opacity: 0, y: "calc(var(--u) * -8)" },
      animate: { opacity: 1, y: "calc(var(--u) * 0)" },
      exit: { opacity: 0, transition: tween(0.15) },
      transition: springD(0.35, 0, 0.18),
    },
    /** Inline disclosure (name editor, color picker, admin reveals): drops in under its row and fades, lifts back out the same way.
     *  Transform and opacity only: the rows below move at once, nothing is measured. Em offset so it also works outside the phone canvas. */
    bankExpand: {
      initial: { opacity: 0, y: "-0.5em" },
      animate: { opacity: 1, y: "0em" },
      exit: { opacity: 0, y: "-0.5em", transition: tween(0.12) },
      transition: springD(0.35, 0, 0.2),
    },
    /** Chart data for another period: Charts cross-dissolves, nothing moves. */
    bankChart: {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0, transition: tween(0.12) },
      transition: tween(0.25),
    },
    /** Carousel paging after a drag. Physics form so the caller's release velocity carries into the snap. */
    bankSnap: {
      transition: springV(0.45, 0, 0.22),
    },
    /** Selection pills (tab bar, period segments, dots) and switch knobs: `.snappy` slide. */
    bankThumb: {
      transition: snappy,
    },
    /** Rolling digits (RollingNumber), SwiftUI numericText. */
    bankNumber: {
      transition: springD(0.45, 0, 0.2),
    },
    /** Value swap in place (balance hidden/shown, copied label): SwiftUI `.blurReplace`. */
    bankValue: {
      initial: { opacity: 0, scale: 0.9, filter: "blur(4px)" },
      animate: { opacity: 1, scale: 1, filter: "blur(0px)" },
      exit: {
        opacity: 0,
        scale: 0.9,
        filter: "blur(4px)",
        transition: tween(0.15),
      },
      transition: springD(0.3, 0, 0.18),
    },
  } satisfies Record<string, AnimPreset>;
}
