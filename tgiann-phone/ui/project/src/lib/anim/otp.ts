import type { AnimTools, AnimPreset } from "@/lib/anim/factory";

/** One-time code suggestion over a code field: the row opens its own height and the card rises into it, leaving the same way.
 *  Reduced and off keep the height change (no jump of the field below) without the rise. */
export function otpPresets({ tween, springD, dur }: AnimTools) {
  const still = dur(1) !== 1;
  const open = springD(0.4, 0, 0.2);

  return {
    otpRow: {
      initial: { height: 0 },
      animate: { height: "auto" },
      exit: { height: 0, transition: springD(0.35, 0, 0.16) },
      transition: open,
    },
    otpCard: still
      ? {
          initial: { opacity: 0 },
          animate: { opacity: 1 },
          exit: { opacity: 0, transition: tween(0.12) },
          transition: tween(0.18),
        }
      : {
          initial: { opacity: 0, y: "calc(var(--u) * 10)", scale: 0.97 },
          animate: { opacity: 1, y: "calc(var(--u) * 0)", scale: 1 },
          exit: {
            opacity: 0,
            y: "calc(var(--u) * 10)",
            scale: 0.97,
            transition: springD(0.3, 0, 0.14),
          },
          transition: open,
        },
    /** A newer code replacing the shown one. */
    otpSwap: {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0, transition: tween(0.1) },
      transition: tween(0.18),
    },
  } satisfies Record<string, AnimPreset>;
}
