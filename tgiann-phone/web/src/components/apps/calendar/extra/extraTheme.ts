import { alpha, useCalendarTheme, type CalendarTheme } from "@/components/apps/calendar/calendarTheme";

export interface ExtraTheme extends CalendarTheme {
  /** Toggle track off, chips behind glyphs, empty-state circles. */
  raised: string;
  faint: string;
  border: string;
  accentSoft: string;
  dangerSoft: string;
  pending: string;
  pendingSoft: string;
  scrim: string;
  /** Drawer surface. */
  surface: string;
}

const EXTRA_LIGHT = {
  raised: "#eceef2",
  faint: "#a2a6b0",
  border: "rgba(0,0,0,0.06)",
  scrim: "rgba(0,0,0,0.3)",
  surface: "#ffffff",
};

const EXTRA_DARK = {
  raised: "#23262d",
  faint: "#5f6570",
  border: "rgba(255,255,255,0.08)",
  scrim: "rgba(0,0,0,0.55)",
  surface: "#16181d",
};

/** Calendar theme plus the few extra tokens the drawer, browse, approvals and stats screens use. */
export function useExtraTheme(): ExtraTheme {
  const t = useCalendarTheme();
  const extra = t.dark ? EXTRA_DARK : EXTRA_LIGHT;
  return {
    ...t,
    ...extra,
    muted: t.dark ? "#8b919c" : t.muted,
    accentSoft: alpha(t.accent, t.dark ? 0.2 : 0.12),
    dangerSoft: alpha(t.danger, t.dark ? 0.18 : 0.12),
    pending: t.warning,
    pendingSoft: alpha(t.warning, t.dark ? 0.18 : 0.16),
  };
}
