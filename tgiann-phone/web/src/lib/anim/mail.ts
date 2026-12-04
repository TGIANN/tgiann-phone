import type { AnimTools, AnimPreset } from "@/lib/anim/factory";

/**
 * Mail app motion: screens push/pop and compose covers through NavStack; the address
 * suggestions grow out of the To field, the unread dot and account check pop, hints crossfade.
 */
export function mailPresets({ tween, springD }: AnimTools) {
  const snappy = springD(0.35, 0.15, 0.18);
  const quick = springD(0.3, 0, 0.18);

  return {
    /** Address suggestions under the To field (transformOrigin top). */
    mailSuggest: {
      initial: { opacity: 0, scale: 0.96, y: "calc(var(--u) * -6)" },
      animate: { opacity: 1, scale: 1, y: "calc(var(--u) * 0)" },
      exit: {
        opacity: 0,
        scale: 0.98,
        y: "calc(var(--u) * -4)",
        transition: tween(0.12),
      },
      transition: quick,
    },
    /** Unread dot, active-account check, attachment count badge. */
    mailDot: {
      initial: { opacity: 0, scale: 0.4 },
      animate: { opacity: 1, scale: 1 },
      exit: { opacity: 0, scale: 0.4, transition: tween(0.12) },
      transition: snappy,
    },
    /** Inline validation / error line swapping text. */
    mailHint: {
      initial: { opacity: 0, y: "calc(var(--u) * -4)" },
      animate: { opacity: 1, y: "calc(var(--u) * 0)" },
      exit: { opacity: 0, y: "calc(var(--u) * -4)", transition: tween(0.1) },
      transition: tween(0.18),
    },
    /** Compose attachment thumbnail arriving / leaving. */
    mailThumb: {
      initial: { opacity: 0, scale: 0.8 },
      animate: { opacity: 1, scale: 1 },
      exit: { opacity: 0, scale: 0.8, transition: tween(0.12) },
      transition: snappy,
    },
    /** Add-account form swapping between Sign Up and Log In. */
    mailFormSwap: {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0, transition: tween(0.1) },
      transition: tween(0.18),
    },
  } satisfies Record<string, AnimPreset>;
}
