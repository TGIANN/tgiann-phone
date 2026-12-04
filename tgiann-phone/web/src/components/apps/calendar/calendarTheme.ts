import { useAppSelector } from "@/app/hooks";
import { registerAppTheme, type AppTheme } from "@/components/appTheme";

export const CALENDAR_ACCENT = "#0089ff";

export interface CalendarTheme {
  dark: boolean;
  /** Screen background. */
  bg: string;
  /** Cards, list rows, sheets. */
  card: string;
  /** Primary text (titles, day numbers). */
  text: string;
  /** Row titles (90% text). */
  textSoft: string;
  /** Secondary text (weekday names, time ranges). */
  muted: string;
  divider: string;
  accent: string;
  /** Text and icons on the accent fill. */
  onAccent: string;
  /** Round header buttons (menu, search, bell, back). */
  button: string;
  buttonShadow: string;
  /** Icons on the header buttons. */
  buttonIcon: string;
  /** Card drop shadow. */
  cardShadow: string;
  /** Day with no events in the week strip. */
  dot: string;
  /** Weekend weekday labels (accent in dark like the Figma). */
  weekend: string;
  /** Timeline grid line. */
  gridLine: string;
  /** Current time line. */
  now: string;
  danger: string;
  /** Pending / warning badge. */
  warning: string;
  success: string;
  /** Hover fill for list rows and ghost buttons. */
  hover: string;
}

const LIGHT: CalendarTheme = {
  dark: false,
  bg: "#f5f6f8",
  card: "#ffffff",
  text: "#1a1a1a",
  textSoft: "rgba(0,0,0,0.9)",
  muted: "#6b7280",
  divider: "#e5e7eb",
  accent: CALENDAR_ACCENT,
  onAccent: "#ffffff",
  button: "#ffffff",
  buttonShadow: "none",
  buttonIcon: "#1a1a1a",
  cardShadow: "0 calc(var(--u) * 4) calc(var(--u) * 12) rgba(0,0,0,0.04)",
  dot: "#d1d5db",
  weekend: "#6b7280",
  gridLine: "#e5e7eb",
  now: "#ff3b30",
  danger: "#ff3b30",
  warning: "#ff9f0a",
  success: "#73b74e",
  hover: "rgba(0,0,0,0.04)",
};

const DARK: CalendarTheme = {
  dark: true,
  bg: "#0f1115",
  card: "#16181d",
  text: "#ffffff",
  textSoft: "rgba(255,255,255,0.9)",
  muted: "#6b7280",
  divider: "rgba(255,255,255,0.08)",
  accent: CALENDAR_ACCENT,
  onAccent: "#ffffff",
  button: "#16181d",
  buttonShadow: "inset 0 calc(var(--u) * 4) calc(var(--u) * 12) rgba(255,255,255,0.25)",
  buttonIcon: "#ffffff",
  cardShadow: "0 calc(var(--u) * 4) calc(var(--u) * 12) rgba(0,0,0,0.04)",
  dot: "#3a3f48",
  weekend: CALENDAR_ACCENT,
  gridLine: "rgba(255,255,255,0.1)",
  now: "#ff453a",
  danger: "#ff453a",
  warning: "#ff9f0a",
  success: "#73b74e",
  hover: "rgba(255,255,255,0.05)",
};

const MENU_RADIUS = "calc(var(--u) * 14)";

const OVERLAYS: Record<"dark" | "light", AppTheme> = {
  light: {
    bg: LIGHT.card,
    text: LIGHT.text,
    muted: LIGHT.muted,
    button: LIGHT.bg,
    divider: LIGHT.divider,
    accent: CALENDAR_ACCENT,
    menu: {
      bg: "#ffffff",
      text: LIGHT.text,
      muted: LIGHT.muted,
      danger: LIGHT.danger,
      hover: "rgba(0,0,0,0.05)",
      divider: LIGHT.divider,
      radius: MENU_RADIUS,
      shadow: "0 calc(var(--u) * 8) calc(var(--u) * 24) rgba(0,0,0,0.12)",
    },
  },
  dark: {
    bg: "#1b1e24",
    text: DARK.text,
    muted: "#8b919c",
    button: "#262a31",
    divider: DARK.divider,
    accent: CALENDAR_ACCENT,
    menu: {
      bg: "#1f2228",
      text: DARK.text,
      muted: "#8b919c",
      danger: DARK.danger,
      hover: "rgba(255,255,255,0.06)",
      divider: DARK.divider,
      radius: MENU_RADIUS,
      shadow: "0 calc(var(--u) * 10) calc(var(--u) * 30) rgba(0,0,0,0.55)",
    },
  },
};

registerAppTheme("calendar", OVERLAYS.dark);

/** Calendar colors for the phone light/dark theme; also points the "calendar" overlay skin (sheets, dialogs, menus) at the same mode. */
export function useCalendarTheme(): CalendarTheme {
  const mode = useAppSelector((s) => s.settings.theme) === "dark" ? "dark" : "light";
  registerAppTheme("calendar", OVERLAYS[mode]);
  return mode === "dark" ? DARK : LIGHT;
}

/** Readable text on a category fill: dark text on pale fills, white otherwise. */
export function textOn(hex: string): { text: string; sub: string } {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return { text: "rgba(255,255,255,0.9)", sub: "rgba(255,255,255,0.8)" };
  const n = parseInt(m[1], 16);
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.75 ? { text: "rgba(26,26,26,0.9)", sub: "rgba(26,26,26,0.8)" } : { text: "rgba(255,255,255,0.9)", sub: "rgba(255,255,255,0.8)" };
}

/** Hex color to rgba() (old CEF: no color-mix, no /N modifiers). */
export function alpha(hex: string, a: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
