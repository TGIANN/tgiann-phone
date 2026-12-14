import type { MotionProps, TargetAndTransition, Variants } from "motion/react";
import type { AnimTools } from "@/lib/anim/factory";
import { NAV_DIM, NAV_PARALLAX } from "@/lib/anim/system";

type Dir = 1 | -1;

export function setupPresets({ tween, glide, dur }: AnimTools) {
  const push = glide(0.45, 0, 0.3);
  const crossfadeOnly = dur(1) !== 1;

  const page: Variants = crossfadeOnly
    ? {
        enter: { opacity: 0, transform: "translateX(0%)" },
        center: {
          opacity: 1,
          transform: "translateX(0%)",
          transition: tween(0.3),
        },
        exit: {
          opacity: 0,
          transform: "translateX(0%)",
          transition: tween(0.3),
        },
      }
    : {
        enter: (d: Dir) =>
          d === 1
            ? { transform: "translateX(100%)", zIndex: 2 }
            : { transform: `translateX(${NAV_PARALLAX})`, zIndex: 1 },
        center: (d: Dir) => ({
          transform: "translateX(0%)",
          zIndex: d === 1 ? 2 : 1,
          transition: push,
        }),
        exit: (d: Dir) =>
          d === 1
            ? {
                transform: `translateX(${NAV_PARALLAX})`,
                zIndex: 1,
                transition: push,
              }
            : { transform: "translateX(100%)", zIndex: 2, transition: push },
      };

  const dim: Variants = crossfadeOnly
    ? { enter: { opacity: 0 }, center: { opacity: 0 }, exit: { opacity: 0 } }
    : {
        enter: (d: Dir) => ({ opacity: d === 1 ? 0 : NAV_DIM }),
        center: { opacity: 0, transition: push },
        exit: (d: Dir) => ({
          opacity: d === 1 ? NAV_DIM : 0,
          transition: push,
        }),
      };

  return {
    /** Shared-axis step swap, kept for the billing create wizard. Needs `custom={direction}`. */
    setupStep: {
      variants: {
        enter: (direction: Dir) => ({ x: `${direction * 12}%`, opacity: 0 }),
        center: { x: "0%", opacity: 1, transition: tween(0.3) },
        exit: (direction: Dir) => ({
          x: `${direction * -12}%`,
          opacity: 0,
          transition: tween(0.15),
        }),
      },
      initial: "enter",
      animate: "center",
      exit: "exit",
    } satisfies MotionProps,
    /** Setup wizard page: push / pop (next from the right over a parallaxed, dimmed previous page); crossfade when motion is reduced. Needs `custom={direction}` on AnimatePresence and the page. */
    setupPage: {
      variants: page,
      initial: "enter",
      animate: "center",
      exit: "exit",
    } satisfies MotionProps,
    /** Dim layer inside a setup page; inherits the page's variant labels. */
    setupPageDim: { variants: dim } satisfies MotionProps,
    /** Hello greeting word swap: crossfade with a light blur and scale, text only. */
    setupGreeting: {
      initial: { opacity: 0, scale: 0.94, filter: "blur(calc(var(--u) * 8))" },
      animate: {
        opacity: 1,
        scale: 1,
        filter: "blur(calc(var(--u) * 0))",
        transition: tween(0.6),
      },
      exit: {
        opacity: 0,
        scale: 1.04,
        filter: "blur(calc(var(--u) * 8))",
        transition: tween(0.45),
      },
    } satisfies MotionProps,
    /** Passcode dots: horizontal shake on a mismatch. */
    setupShake: {
      shake: {
        x: ["0%", "-8%", "8%", "-6%", "6%", "-3%", "0%"],
        transition: tween(0.45),
      } as TargetAndTransition,
      rest: { x: "0%" } as TargetAndTransition,
    },
    /** Inline hint / error line swap under a form. */
    setupHint: {
      initial: { opacity: 0, y: "-30%" },
      animate: { opacity: 1, y: "0%", transition: tween(0.2) },
      exit: { opacity: 0, y: "0%", transition: tween(0.12) },
    } satisfies MotionProps,
  };
}
