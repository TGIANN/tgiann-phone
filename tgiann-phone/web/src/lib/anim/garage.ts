import type { TargetAndTransition } from "motion/react";
import type { AnimPreset, AnimTools } from "@/lib/anim/factory";

/** Where the hero car starts: its offset (u) and scale relative to its resting box in the detail. */
export interface HeroFrom {
  x: number;
  y: number;
  scale: number;
}

const px = (n: number) => `calc(var(--u) * ${n})`;

/**
 * Garage: list -> detail is the 18+ zoom transition done with transforms only.
 * The detail fades and settles in place while the car image flies from the tapped
 * card into the hero stage (spring 0.5 / bounce 0); back runs the same path in reverse.
 */
export function garagePresets({ tween, springD, dur }: AnimTools) {
  const zoom = springD(0.5, 0, 0.3);
  const fadeIn = tween(0.2);

  return {
    /** Detail screen body: content crossfades in the first 40% of the spring, a slight scale adds depth. */
    garageDetail: {
      initial: { opacity: 0, scale: 0.96 },
      animate: { opacity: 1, scale: 1 },
      exit: {
        opacity: 0,
        scale: 0.96,
        transition: {
          ...zoom,
          opacity: { duration: dur(0.34), ease: [0.4, 0, 1, 1] },
        },
      },
      transition: { ...zoom, opacity: fadeIn },
    },
    /** Hero car flying out of the card image (and back into it on close; `scrolled` u keeps the landing spot while the detail is scrolled).
     *  Without a source rect it rises into place. */
    garageHero: (from: HeroFrom | null, scrolled = 0): AnimPreset => {
      const start = from
        ? { x: px(from.x), y: px(from.y), scale: from.scale }
        : { x: px(0), y: px(24), scale: 0.9 };
      return {
        initial: start,
        animate: { x: px(0), y: px(0), scale: 1 },
        exit: {
          ...start,
          y: from ? px(from.y + scrolled) : start.y,
          transition: zoom,
        },
        transition: zoom,
      };
    },
    /** List behind an open detail: steps back and dims like the source of a zoom. */
    garageBehind: {
      covered: { scale: 0.94, transition: zoom } as TargetAndTransition,
      top: { scale: 1, transition: zoom } as TargetAndTransition,
    },
    /** Step swap inside a sheet (quote -> on the way -> arrived): crossfade with a short rise. */
    garageStep: {
      initial: { opacity: 0, y: px(10) },
      animate: { opacity: 1, y: px(0) },
      exit: { opacity: 0, y: px(-6), transition: tween(0.12) },
      transition: springD(0.35, 0, 0.18),
    },
  };
}
