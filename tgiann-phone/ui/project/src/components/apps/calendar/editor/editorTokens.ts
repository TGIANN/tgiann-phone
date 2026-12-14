import type { CSSProperties } from "react";
import { useCalendarTheme } from "@/components/apps/calendar/calendarTheme";
import type { SegmentedTheme } from "@/components/common/Segmented";

export interface EditorTokens {
  dark: boolean;
  bg: string;
  /** Bottom fade under the primary button: bg at 0 alpha. */
  bgClear: string;
  card: string;
  cardShadow: string;
  text: string;
  subtitle: string;
  muted: string;
  icon: string;
  cardIcon: string;
  divider: string;
  chip: string;
  chevron: string;
  accent: string;
  danger: string;
  /** Bottom sheets: solid card, field fill, hover fill. */
  sheet: string;
  field: string;
  hover: string;
  segmented: SegmentedTheme;
}

const ACCENT = "#0089ff";
const DANGER_LIGHT = "#ff3b30";
const DANGER_DARK = "#ff453a";

const LIGHT: EditorTokens = {
  dark: false,
  bg: "#f5f6f8",
  bgClear: "rgba(245,246,248,0)",
  card: "#ffffff",
  cardShadow: "0 calc(var(--u) * 4) calc(var(--u) * 25) rgba(0,0,0,0.1)",
  text: "#1a1a1a",
  subtitle: "rgba(0,0,0,0.9)",
  muted: "#6b7280",
  icon: "#111111",
  cardIcon: "#111111",
  divider: "#e6e8eb",
  chip: "#f0f2f5",
  chevron: "#444444",
  accent: ACCENT,
  danger: DANGER_LIGHT,
  sheet: "#ffffff",
  field: "#f0f2f5",
  hover: "rgba(0,0,0,0.05)",
  segmented: { track: "#e6e8eb", thumb: "#ffffff", text: "#6b7280", activeText: "#1a1a1a", hoverText: "#1a1a1a" },
};

const DARK: EditorTokens = {
  dark: true,
  bg: "#0f1115",
  bgClear: "rgba(15,17,21,0)",
  card: "#16181d",
  cardShadow: "0 calc(var(--u) * 4) calc(var(--u) * 12) rgba(0,0,0,0.04)",
  text: "#ffffff",
  subtitle: "rgba(107,114,128,0.9)",
  muted: "#6b7280",
  icon: "#6b7280",
  cardIcon: "#6b7280",
  divider: "#2c2f36",
  chip: "#1f2228",
  chevron: "#ffffff",
  accent: ACCENT,
  danger: DANGER_DARK,
  sheet: "#1f2228",
  field: "#2c2f36",
  hover: "rgba(255,255,255,0.06)",
  segmented: { track: "#16181d", thumb: "#2c2f36", text: "#6b7280", activeText: "#ffffff", hoverText: "#ffffff" },
};

/** Add Event colors (Figma 249:1771 light / 249:1889 dark); also keeps the "calendar" overlay skin on the current mode. */
export function useEditorTokens(): EditorTokens {
  return useCalendarTheme().dark ? DARK : LIGHT;
}

/** CSS variables the editor classes read (hover fills, focus rings, placeholders); set on the editor root and on every sheet body (sheets portal out of the root). */
export const editorVars = (tk: EditorTokens) =>
  ({ "--ed-accent": tk.accent, "--ed-hover": tk.hover, "--ed-muted": tk.muted, "--ed-text": tk.text }) as CSSProperties;
