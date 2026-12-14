import { useAppSelector } from "@/app/hooks";
import { registerAppTheme, type AppTheme } from "@/components/appTheme";
import type { SearchFieldTheme } from "@/components/common/SearchField";

export interface ClockTheme {
  dark: boolean;
  bg: string;
  card: string;
  cardHover: string;
  cardShadow: string;
  text: string;
  muted: string;
  faint: string;
  divider: string;
  /** Round header button and small action buttons. */
  control: string;
  accent: string;
  accentHover: string;
  accentSoft: string;
  bar: string;
  barShadow: string;
  switchOff: string;
  /** Stopwatch / timer dial: outer band and inner face. */
  dialBand: string;
  dialFace: string;
  sheet: string;
  field: string;
  danger: string;
  good: string;
  search: SearchFieldTheme;
}

const u = (n: number) => `calc(var(--u) * ${n})`;

const THEMES: Record<"light" | "dark", ClockTheme> = {
  light: {
    dark: false,
    bg: "#f5f6f8",
    card: "#ffffff",
    cardHover: "#fafbfc",
    cardShadow: `0 ${u(4)} ${u(12)} rgba(0,0,0,0.04)`,
    text: "#111111",
    muted: "rgba(17,17,17,0.7)",
    faint: "#6b7280",
    divider: "rgba(17,17,17,0.08)",
    control: "#ffffff",
    accent: "#0089ff",
    accentHover: "#1a95ff",
    accentSoft: "rgba(0,137,255,0.1)",
    bar: "#fdfdfe",
    barShadow: `0 ${u(-4)} ${u(20)} rgba(37,99,235,0.08)`,
    switchOff: "#e3e5e9",
    dialBand: "#ffffff",
    dialFace: "#f0f1f3",
    sheet: "#ffffff",
    field: "#f2f3f5",
    danger: "#ff3b30",
    good: "#34c759",
    search: { bg: "#eceef1", text: "#111111", muted: "#6b7280", clear: "chip", clearBg: "rgba(17,17,17,0.12)" },
  },
  dark: {
    dark: true,
    bg: "#0f1115",
    card: "#16181d",
    cardHover: "#1b1e24",
    cardShadow: `0 ${u(4)} ${u(12)} rgba(0,0,0,0.2)`,
    text: "#ffffff",
    muted: "#9ea3ad",
    faint: "#6b7280",
    divider: "rgba(255,255,255,0.07)",
    control: "#1f2228",
    accent: "#0089ff",
    accentHover: "#1a95ff",
    accentSoft: "rgba(0,137,255,0.14)",
    bar: "#1c1f24",
    barShadow: `0 ${u(-4)} ${u(20)} rgba(0,0,0,0.25)`,
    switchOff: "#33363d",
    dialBand: "#16181d",
    dialFace: "#1f2228",
    sheet: "#1f2228",
    field: "#16181d",
    danger: "#ff453a",
    good: "#30d158",
    search: { bg: "#16181d", text: "#ffffff", muted: "#9ea3ad", clear: "chip", clearBg: "rgba(255,255,255,0.14)" },
  },
};

const overlay = (t: ClockTheme): AppTheme => ({
  bg: t.sheet,
  text: t.text,
  muted: t.muted,
  button: t.dark ? "#2a2d34" : "#eef0f3",
  divider: t.divider,
  accent: t.accent,
});

registerAppTheme("clock", overlay(THEMES.light));

/** Clock palette for the phone theme; its sheets read it through the "clock" key. */
export function useClockTheme(): ClockTheme {
  const t = THEMES[useAppSelector((s) => s.settings.theme) === "dark" ? "dark" : "light"];
  registerAppTheme("clock", overlay(t));
  return t;
}
