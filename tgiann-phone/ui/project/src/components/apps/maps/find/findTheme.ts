import { useAppSelector } from "@/app/hooks";
import type { SegmentedTheme } from "@/components/common/Segmented";
import type { EmptyStateTheme } from "@/components/common/EmptyState";
import { MAPS_ACCENT } from "@/components/apps/maps/mapsTheme";

export interface FindTheme {
  dark: boolean;
  /** Floating panel over the map (Figma place card, drawn solid). */
  panel: string;
  /** Bottom sheets: solid. */
  sheet: string;
  /** Inset block inside the panel (rows group, message box). */
  card: string;
  /** Round action chips, secondary buttons, inputs. */
  chip: string;
  chipHover: string;
  text: string;
  muted: string;
  divider: string;
  accent: string;
  accentSoft: string;
  danger: string;
  success: string;
  shadow: string;
  segmented: SegmentedTheme;
  empty: EmptyStateTheme;
}


const LIGHT: FindTheme = {
  dark: false,
  panel: "rgba(255,255,255,0.94)",
  sheet: "#ffffff",
  card: "#f3f5f8",
  chip: "#eceff3",
  chipHover: "#e2e6eb",
  text: "#14161a",
  muted: "#6b7280",
  divider: "rgba(17,17,17,0.08)",
  accent: MAPS_ACCENT,
  accentSoft: "rgba(0,137,255,0.12)",
  danger: "#ff3b30",
  success: "#34c759",
  shadow: "0 calc(var(--u)*10) calc(var(--u)*30) rgba(0,0,0,0.18)",
  segmented: { track: "#eceff3", thumb: "#ffffff", text: "#6b7280", activeText: "#14161a", hoverText: "#14161a" },
  empty: { chip: "#eceff3", text: "#14161a", muted: "#6b7280" },
};

const DARK: FindTheme = {
  dark: true,
  panel: "rgba(31,34,40,0.94)",
  sheet: "#1f2228",
  card: "#171a1f",
  chip: "#2a2e35",
  chipHover: "#343942",
  text: "#ffffff",
  muted: "#a3a9b4",
  divider: "rgba(255,255,255,0.08)",
  accent: MAPS_ACCENT,
  accentSoft: "rgba(0,137,255,0.18)",
  danger: "#ff453a",
  success: "#30d158",
  shadow: "0 calc(var(--u)*10) calc(var(--u)*30) rgba(0,0,0,0.4)",
  segmented: { track: "#16181d", thumb: "#343942", text: "#a3a9b4", activeText: "#ffffff", hoverText: "#ffffff" },
  empty: { chip: "#2a2e35", text: "#ffffff", muted: "#a3a9b4" },
};

/** Find / Saved skin, follows the phone theme like the map style does. */
export function useFindTheme(): FindTheme {
  return useAppSelector((s) => s.settings.theme) === "dark" ? DARK : LIGHT;
}
