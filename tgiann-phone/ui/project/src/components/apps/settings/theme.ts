import { useAppSelector } from "@/app/hooks";
import type { ListTheme } from "@/components/common/listTheme";

export interface SettingsTheme {
  bg: string;
  card: string;
  text: string;
  muted: string;
  divider: string;
  /** Gray icon chip (General/Security rows). */
  chipBg: string;
  chipIcon: string;
  /** Pressed-row feedback. */
  press: string;
}

const THEMES = {
  light: {
    bg: "#f5f6f8",
    card: "#ffffff",
    text: "#1a1a1a",
    muted: "#6b7280",
    divider: "rgba(17,17,17,0.07)",
    chipBg: "#f5f6f8",
    chipIcon: "#1a1a1a",
    press: "rgba(17,17,17,0.05)",
  },
  dark: {
    bg: "#0f1115",
    card: "#16181d",
    text: "#ffffff",
    muted: "#b3b8c2",
    divider: "rgba(255,255,255,0.07)",
    chipBg: "#8e8e93",
    chipIcon: "#ffffff",
    press: "rgba(255,255,255,0.06)",
  },
} satisfies Record<string, SettingsTheme>;

export function useSettingsTheme(): SettingsTheme {
  const theme = useAppSelector((s) => s.settings.theme);
  return THEMES[theme];
}

/** Settings palette for the shared list kit. */
export function listTheme(t: SettingsTheme): ListTheme {
  return { card: t.card, text: t.text, muted: t.muted, divider: t.divider, danger: "#ff3b30" };
}
