import type { MotionProps } from "motion/react";
import type { AnimTools, AnimPreset } from "@/lib/anim/factory";

type Dir = 1 | -1;

/**
 * Calendar app motion: screens push/pop through NavStack,
 * months page sideways on a shared axis, the selection circle slides with `.snappy`, day content crossfades.
 */
export function calendarPresets({ tween, springD }: AnimTools) {
  const snappy = springD(0.35, 0.15, 0.18);
  const page = springD(0.42, 0, 0.22);

  return {
    /** Month grid paging (chevrons, swipe, wheel). Needs `custom={direction}` on AnimatePresence and the grid. */
    calMonthPage: {
      variants: {
        enter: (d: Dir) => ({ x: `${d * 24}%`, opacity: 0 }),
        center: { x: "0%", opacity: 1, transition: page },
        exit: (d: Dir) => ({
          x: `${d * -24}%`,
          opacity: 0,
          transition: tween(0.14),
        }),
      },
      initial: "enter",
      animate: "center",
      exit: "exit",
    } satisfies MotionProps,
    /** Selected day circle / week strip pill moving to the tapped day. */
    calSelect: {
      transition: snappy,
    },
    /** Selection circle appearing on a day. */
    calSelectPop: {
      initial: { opacity: 0, scale: 0.6 },
      animate: { opacity: 1, scale: 1 },
      exit: { opacity: 0, scale: 0.6, transition: tween(0.1) },
      transition: snappy,
    },
    /** Day timeline / upcoming list content for another day: plain crossfade, nothing slides. */
    calDaySwap: {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0, transition: tween(0.1) },
      transition: tween(0.2),
    },
    /** Floating add button entering. */
    calFab: {
      initial: { opacity: 0, scale: 0.7 },
      animate: { opacity: 1, scale: 1 },
      exit: { opacity: 0, scale: 0.7, transition: tween(0.12) },
      transition: snappy,
    },
  } satisfies Record<string, AnimPreset | MotionProps>;
}
