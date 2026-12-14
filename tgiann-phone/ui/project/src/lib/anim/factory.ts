import type { MotionProps, Transition } from "motion/react";
import type { MotionLevel } from "@/store/settingsSlice";

export type AnimPreset = Pick<
  MotionProps,
  "initial" | "animate" | "exit" | "transition"
>;

/** Level-aware transition builders — every preset file receives these. */
export interface AnimTools {
  /** Scales a duration by the motion level (0 when off, halved when reduced). */
  dur: (seconds: number) => number;
  tween: (seconds: number) => Transition;
  /** Spring at full level, fast tween fallback otherwise. */
  spring: (
    stiffness: number,
    damping: number,
    fallbackSeconds: number,
  ) => Transition;
  /** Spring (`response` seconds, `bounce` 0-1) — motion's visualDuration is response / 1.2. Tween fallback otherwise. */
  springD: (
    response: number,
    bounce: number,
    fallbackSeconds: number,
  ) => Transition;
  /** Same Spring in physics form: the only form that keeps a gesture's release `velocity` (time-based springs zero it). */
  springV: (
    response: number,
    bounce: number,
    fallbackSeconds: number,
  ) => Transition;
  /**
   * The Spring (`springV`) for literal `transform` / `opacity` targets: CEF 144 has CSS linear(), so Motion hands
   * the spring to WAAPI and it runs on Chromium's compositor thread, smooth while other NUIs keep the main thread busy.
   */
  glide: (
    response: number,
    bounce: number,
    fallbackSeconds: number,
  ) => Transition;
}

export function createAnimTools(level: MotionLevel): AnimTools {
  const off = level === "off";
  const reduced = level === "reduced";

  const dur = (seconds: number): number =>
    off ? 0 : reduced ? seconds * 0.5 : seconds;

  const tween = (seconds: number): Transition => ({
    duration: dur(seconds),
    ease: "easeOut",
  });

  const spring = (
    stiffness: number,
    damping: number,
    fallbackSeconds: number,
  ): Transition =>
    off || reduced
      ? tween(fallbackSeconds)
      : { type: "spring", stiffness, damping };

  const springD = (
    response: number,
    bounce: number,
    fallbackSeconds: number,
  ): Transition =>
    off || reduced
      ? tween(fallbackSeconds)
      : { type: "spring", visualDuration: response / 1.2, bounce };

  // Spring from response and bounce: stiffness = (2π / duration)², damping = 4π(1 - bounce) / duration, mass 1
  const springV = (
    response: number,
    bounce: number,
    fallbackSeconds: number,
  ): Transition => {
    const stiffness = ((2 * Math.PI) / response) ** 2;
    const damping = (4 * Math.PI * (1 - bounce)) / response;
    return spring(stiffness, damping, fallbackSeconds);
  };

  const glide = springV;

  return { dur, tween, spring, springD, springV, glide };
}
