import type { TargetAndTransition, Transition, Variants } from "motion/react";
import type { AnimTools, AnimPreset } from "@/lib/anim/factory";

/** Size class of an pulse view: picks the spring bounce and how the leaving content moves. */
export type PulseSize = "idle" | "compact" | "medium" | "wide";

/** Previous and next size class, handed to the leaving content through AnimatePresence `custom`. */
export interface PulseSwap {
  from: PulseSize;
  to: PulseSize;
}

const SHAPE_S = 0.8;
const FADE_S = 0.3;
const ENTER_DELAY_S = 0.05;
const BLUR_U = 5;
/** How far the clock slides left while pulse activity ears sit beside the hole. */
const TIME_YIELD_U = 14;

const BOUNCE: Partial<Record<string, number>> = {
  "idle-compact": 0.5,
  "compact-idle": 0.3,
  "compact-medium": 0.35,
  "medium-compact": 0.3,
  "idle-medium": 0.3,
  "medium-idle": 0.2,
  "wide-idle": 0.25,
  "wide-compact": 0.3,
};
const DEFAULT_BOUNCE = 0.4;

/** Leaving content follows the shape: shrinks into a smaller view, swells out of a larger one. */
const LEAVE_MOVE: Partial<
  Record<string, { scale?: number; scaleX?: number; y?: number }>
> = {
  "compact-idle": { scale: 0.9, scaleX: 0.9 },
  "compact-medium": { scale: 1.4, y: 7.5 },
  "compact-wide": { scale: 1.3, y: 12 },
  "medium-idle": { scale: 0.7, y: -7.5 },
  "medium-compact": { scale: 0.7, y: -7.5 },
  "medium-wide": { scale: 1.2, y: 10 },
  "wide-idle": { scale: 0.75, y: -12 },
  "wide-compact": { scale: 0.75, y: -12 },
  "wide-medium": { scale: 0.85, y: -8 },
};

const blur = (n: number) => `blur(calc(var(--u) * ${n}))`;
/** Literal transform strings: on CEF 144 Motion hands a spring on them to WAAPI (linear()), off the main thread. */
const scaleTo = (s: number) => `scale(${s})`;
const leaveTo = (y: number, sx: number, sy: number) => `translateY(calc(var(--u) * ${y})) scale(${sx}, ${sy})`;

export function pulsePresets({ dur, tween, spring }: AnimTools) {
  const full = dur(1) === 1;
  /** Endless decorative loops: full motion only (reduced must be calmer, not faster). */
  const loops = full;
  const morph = spring(400, 30, 0.25);
  // Opacity / blur fade as a tween: a bouncy spring would dip them back under 1 on the way in
  const fade = {
    inherit: true,
    type: "tween",
    duration: dur(FADE_S),
    ease: "easeOut",
  } as const;

  const shape = ({ from, to }: PulseSwap): Transition =>
    full
      ? {
          type: "spring",
          bounce: BOUNCE[`${from}-${to}`] ?? DEFAULT_BOUNCE,
          duration: SHAPE_S,
        }
      : tween(FADE_S);

  return {
    /** Spring (or tween) of the pulse shape's box, sampled into clip-path keyframes by PulseShapeMotion. */
    pulseShape: shape,
    /** Content of the shown view: blurs and scales in just after the shape starts moving. */
    pulseEnter: (swap: PulseSwap): AnimPreset => ({
      initial: { opacity: 0, transform: scaleTo(0.9), filter: blur(BLUR_U) },
      animate: {
        opacity: 1,
        transform: scaleTo(1),
        filter: blur(0),
        transition: {
          ...shape(swap),
          delay: dur(ENTER_DELAY_S),
          opacity: fade,
          filter: fade,
        } as Transition,
      },
    }),
    /** Unclipped copy of the shown view: invisible while current, plays the leave outside the shape when swapped. */
    pulseLeave: {
      // Same function list as the exit: from "none" Motion would start the leave at scale(0, 0)
      initial: { opacity: 0, transform: leaveTo(0, 1, 1) },
      exit: (swap: PulseSwap) => {
        const move = LEAVE_MOVE[`${swap.from}-${swap.to}`] ?? {};
        const sy = move.scale ?? 1;
        return {
          transform: leaveTo(move.y ?? 0, move.scaleX ?? sy, sy),
          opacity: [1, 0],
          filter: blur(BLUR_U),
          transition: {
            ...shape(swap),
            opacity: fade,
            filter: fade,
          } as Transition,
        };
      },
    } satisfies Variants,
    /** Bubble effect when a new notification replaces the shown one. */
    pulseBubble: {
      transform: [scaleTo(1), scaleTo(1.05), scaleTo(1)],
      transition: { duration: dur(0.4), times: [0, 0.4, 1], ease: "easeOut" },
    } as TargetAndTransition,
    /** Accept handset of a ringing call: a short wiggle, then a rest (WAAPI keyframes, no rAF loop). */
    pulseWiggle: loops
      ? {
          animate: {
            transform: [
              "rotate(0deg)",
              "rotate(-14deg)",
              "rotate(12deg)",
              "rotate(-9deg)",
              "rotate(7deg)",
              "rotate(0deg)",
            ],
          },
          transition: {
            duration: 0.9,
            ease: "easeInOut" as const,
            repeat: Infinity,
            repeatDelay: 1.4,
          },
        }
      : {},
    /** Voice memo level bar: breathes while someone in range talks. */
    pulseLevelBar: (index: number, talking: boolean): AnimPreset =>
      loops && talking
        ? {
            animate: {
              transform: [
                "scaleY(1)",
                "scaleY(0.55)",
                "scaleY(0.9)",
                "scaleY(1)",
              ],
            },
            transition: {
              duration: 0.9 + (index % 4) * 0.12,
              delay: (index % 5) * 0.09,
              ease: "easeInOut" as const,
              repeat: Infinity,
            },
          }
        : { animate: { transform: "scaleY(1)" }, transition: tween(0.2) },
    /** Ring / Silent bell: rings when sound comes back, a short shake when it goes silent. */
    pulseBell: (silent: boolean): AnimPreset => ({
      initial: { rotate: 0, x: 0 },
      animate: {
        rotate: loops
          ? silent
            ? [0, -15, 5, -2, 0]
            : [0, 20, -15, 12.5, -10, 10, -7.5, 7.5, -5, 5, 0]
          : 0,
        x: `calc(var(--u) * ${silent ? 9 : 0})`,
        transition: {
          duration: silent ? 0.5 : 0.9,
          ease: "easeInOut",
          x: shape({ from: "compact", to: "compact" }),
        },
      },
    }),
    /** Red capsule behind the bell while silent. */
    pulseSilentPill: {
      initial: { scaleX: 0, opacity: 0 },
      animate: {
        scaleX: 1,
        opacity: 1,
        transition: {
          ...shape({ from: "idle", to: "compact" }),
          opacity: fade,
        } as Transition,
      },
    } satisfies AnimPreset,
    /** Slash drawn over the bell once it settles. */
    pulseBellSlash: {
      initial: { scaleY: 0 },
      animate: {
        scaleY: 1,
        transition: {
          delay: dur(0.15),
          duration: dur(0.125),
          ease: "easeInOut",
        },
      },
    } satisfies AnimPreset,
    /** Timer digit rolling up as the countdown ticks. */
    pulseDigit: {
      initial: { opacity: 0, y: "calc(var(--u) * 12)", filter: blur(2) },
      animate: {
        opacity: 1,
        y: "calc(var(--u) * 0)",
        filter: blur(0),
        transition: {
          ...shape({ from: "medium", to: "compact" }),
          opacity: fade,
          filter: fade,
        } as Transition,
      },
      exit: {
        opacity: 0,
        y: "calc(var(--u) * -12)",
        filter: blur(2),
        transition: {
          ...shape({ from: "medium", to: "compact" }),
          opacity: fade,
          filter: fade,
        } as Transition,
      },
    } satisfies AnimPreset,
    /** Play / pause glyph swap. */
    pulseGlyphSwap: {
      initial: { opacity: 0, scale: 0.5, filter: blur(4) },
      animate: {
        opacity: 1,
        scale: 1,
        filter: blur(0),
        transition: tween(0.1),
      },
      exit: { opacity: 0, scale: 0.5, filter: blur(4), transition: tween(0.1) },
    } satisfies AnimPreset,
    /** Front camera lens: only visible while the pulse is the bare hole, a capsule or the lock. */
    pulseLens: (visible: boolean): TargetAndTransition => ({
      opacity: visible ? 1 : 0,
      transition: tween(0.15),
    }),
    /** Status bar clock making room for the pulse activity ears. */
    statusTimeYield: (yielding: boolean): TargetAndTransition => ({
      transform: `translateX(calc(var(--u) * ${yielding ? -TIME_YIELD_U : 0}))`,
      transition: morph,
    }),
    /** Status items hidden under the pulse activity ears or a wide pulse. */
    statusItemYield: (yielding: boolean): TargetAndTransition => ({
      opacity: yielding ? 0 : 1,
      transition: morph,
    }),
  };
}
