import { useAppSelector } from "@/app/hooks";
import { registerAppTheme, type AppTheme } from "@/components/appTheme";
import type { VehicleState } from "@/components/apps/garage/garageTypes";

export interface Tone {
  fg: string;
  bg: string;
}

export interface GarageTheme {
  dark: boolean;
  bg: string;
  card: string;
  cardBorder: string;
  cardShadow: string;
  text: string;
  muted: string;
  faint: string;
  divider: string;
  /** Round buttons and idle chips. */
  control: string;
  controlHover: string;
  press: string;
  accent: string;
  accentHover: string;
  accentSoft: string;
  sheet: string;
  field: string;
  /** Hero stage base behind the car when the paint colour is unknown. */
  stage: string;
  /** Soft floor shadow under the car. */
  floor: string;
  state: Record<VehicleState | "shared", Tone>;
  level: { good: string; mid: string; low: string };
  danger: string;
}

const u = (n: number) => `calc(var(--u) * ${n})`;

const THEMES: Record<"light" | "dark", GarageTheme> = {
  light: {
    dark: false,
    bg: "#f5f6f8",
    card: "#ffffff",
    cardBorder: "rgba(17,24,39,0.05)",
    cardShadow: `0 ${u(1)} ${u(2)} rgba(17,24,39,0.04), 0 ${u(8)} ${u(24)} rgba(17,24,39,0.06)`,
    text: "#111827",
    muted: "#6b7280",
    faint: "#9ca3af",
    divider: "rgba(17,24,39,0.07)",
    control: "#eef0f4",
    controlHover: "#e4e7ed",
    press: "rgba(17,24,39,0.05)",
    accent: "#4a63e8",
    accentHover: "#3f57d6",
    accentSoft: "rgba(74,99,232,0.12)",
    sheet: "#ffffff",
    field: "#f5f6f8",
    stage: "#e9ecf2",
    floor: "rgba(17,24,39,0.28)",
    state: {
      garaged: { fg: "#15803d", bg: "rgba(52,199,89,0.14)" },
      out: { fg: "#1d6fe0", bg: "rgba(10,122,255,0.12)" },
      impounded: { fg: "#c2410c", bg: "rgba(255,149,0,0.16)" },
      shared: { fg: "#8b3fb0", bg: "rgba(175,82,222,0.13)" },
    },
    level: { good: "#34c759", mid: "#ff9f0a", low: "#ff3b30" },
    danger: "#ff3b30",
  },
  dark: {
    dark: true,
    bg: "#0f1115",
    card: "#181b21",
    cardBorder: "rgba(255,255,255,0.06)",
    cardShadow: `0 ${u(8)} ${u(24)} rgba(0,0,0,0.25)`,
    text: "#ffffff",
    muted: "#9ea3ad",
    faint: "#6b7280",
    divider: "rgba(255,255,255,0.07)",
    control: "#252930",
    controlHover: "#2e333b",
    press: "rgba(255,255,255,0.06)",
    accent: "#6680ff",
    accentHover: "#7a91ff",
    accentSoft: "rgba(102,128,255,0.16)",
    sheet: "#1f2228",
    field: "#16181d",
    stage: "#23272f",
    floor: "rgba(0,0,0,0.6)",
    state: {
      garaged: { fg: "#32d74b", bg: "rgba(50,215,75,0.15)" },
      out: { fg: "#4aa3ff", bg: "rgba(64,156,255,0.16)" },
      impounded: { fg: "#ffa01f", bg: "rgba(255,159,10,0.16)" },
      shared: { fg: "#d18cf5", bg: "rgba(191,90,242,0.16)" },
    },
    level: { good: "#30d158", mid: "#ff9f0a", low: "#ff453a" },
    danger: "#ff453a",
  },
};

const overlay = (t: GarageTheme): AppTheme => ({
  bg: t.sheet,
  text: t.text,
  muted: t.muted,
  button: t.control,
  divider: t.divider,
  accent: t.accent,
});

registerAppTheme("garage", overlay(THEMES.dark));

/** Garage palette for the phone theme; sheets and dialogs read it through the "garage" key. */
export function useGarageTheme(): GarageTheme {
  const t = THEMES[useAppSelector((s) => s.settings.theme) === "dark" ? "dark" : "light"];
  registerAppTheme("garage", overlay(t));
  return t;
}

export function levelColor(t: GarageTheme, value: number): string {
  return value >= 50 ? t.level.good : value >= 25 ? t.level.mid : t.level.low;
}
