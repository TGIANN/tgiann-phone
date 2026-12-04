import type { CSSProperties } from "react";
import type { SocialTheme } from "@/components/social/socialTheme";

/** Filled input box of the sign-in screens: theme input fill with a hairline, accent ring while typing, danger ring when invalid. */
export const AUTH_BOX = "flex h-[calc(var(--u)*50)] items-center gap-[calc(var(--u)*6)] rounded-[calc(var(--u)*14)] transition-shadow duration-150 [box-shadow:inset_0_0_0_var(--auth-lw)_var(--auth-line)] focus-within:[box-shadow:inset_0_0_0_calc(var(--u)*2)_var(--auth-ring)]";
export const AUTH_INPUT = "h-full min-w-0 flex-1 bg-transparent text-[calc(var(--u)*16)] outline-none placeholder:text-[var(--auth-ph)]";
export const AUTH_LABEL = "text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-semibold";

export function authBoxStyle(t: SocialTheme, invalid = false): CSSProperties {
  return { background: t.input, "--auth-ring": invalid ? t.danger : t.accent, "--auth-ph": t.muted, "--auth-lw": invalid ? "calc(var(--u) * 2)" : "1px", "--auth-line": invalid ? t.danger : t.divider } as CSSProperties;
}
