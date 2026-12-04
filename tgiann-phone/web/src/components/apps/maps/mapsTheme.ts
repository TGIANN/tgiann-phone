import { useAppSelector } from "@/app/hooks";
import { registerAppTheme, type AppTheme } from "@/components/appTheme";
import type { MapStyle } from "@/types/maps";

export const MAPS_ACCENT = "#0089ff";

export interface MapsTheme {
  dark: boolean;
  /** Screen behind the map while it loads. */
  bg: string;
  /** Floating cards and controls over the map (solid: no backdrop blur in CEF). */
  panel: string;
  panelShadow: string;
  /** Map control buttons (locate / follow). */
  control: string;
  text: string;
  muted: string;
  /** Body copy on cards. */
  body: string;
  divider: string;
  /** Secondary pill buttons (Save / Share). */
  pill: string;
  navBg: string;
  navShadow: string;
  navActive: string;
  sheet: string;
  field: string;
  press: string;
  /** Inner highlight of round glass-look buttons. */
  sheen: string;
}

const THEMES: Record<"dark" | "light", MapsTheme> = {
  light: {
    dark: false,
    bg: "#f5f6f8",
    panel: "rgba(255,255,255,0.94)",
    panelShadow: "0 calc(var(--u) * 6) calc(var(--u) * 20) rgba(37,99,235,0.25)",
    control: "rgba(255,255,255,0.94)",
    text: "#111827",
    muted: "#6b7280",
    body: "#374151",
    divider: "rgba(17,24,39,0.08)",
    pill: "rgba(255,255,255,0.94)",
    navBg: "#ffffff",
    navShadow: "0 calc(var(--u) * 6) calc(var(--u) * 20) rgba(37,99,235,0.25)",
    navActive: "rgba(0,137,255,0.1)",
    sheet: "#ffffff",
    field: "#f5f6f8",
    press: "rgba(17,24,39,0.05)",
    sheen: "inset 0 calc(var(--u) * 4) calc(var(--u) * 12) rgba(255,255,255,0.25)",
  },
  dark: {
    dark: true,
    bg: "#0f1115",
    panel: "rgba(31,34,40,0.94)",
    panelShadow: "0 calc(var(--u) * 6) calc(var(--u) * 20) rgba(22,24,29,0.25)",
    control: "#303031",
    text: "#ffffff",
    muted: "rgba(255,255,255,0.5)",
    body: "rgba(255,255,255,0.7)",
    divider: "rgba(255,255,255,0.08)",
    pill: "rgba(31,34,40,0.94)",
    navBg: "#1f2228",
    navShadow: "0 calc(var(--u) * 6) calc(var(--u) * 20) rgba(22,24,29,0.25)",
    navActive: "rgba(0,137,255,0.1)",
    sheet: "#1f2228",
    field: "#16181d",
    press: "rgba(255,255,255,0.06)",
    sheen: "inset 0 calc(var(--u) * 4) calc(var(--u) * 12) rgba(255,255,255,0.25)",
  },
};

const overlay = (t: MapsTheme): AppTheme => ({
  bg: t.sheet,
  text: t.text,
  muted: t.muted,
  button: t.dark ? "#2c2f36" : "#f0f1f4",
  divider: t.divider,
  accent: MAPS_ACCENT,
});

registerAppTheme("maps", overlay(THEMES.dark));

/** Maps palette for the phone theme; sheets, dialogs and menus read it through the "maps" key. */
export function useMapsTheme(): MapsTheme {
  const mode = useAppSelector((s) => s.settings.theme) === "dark" ? "dark" : "light";
  const t = THEMES[mode];
  registerAppTheme("maps", overlay(t));
  return t;
}

/** Tile style in use: the manual pick, else day/night from the phone theme. */
export function useMapStyle(): MapStyle {
  const manual = useAppSelector((s) => s.maps.style);
  const dark = useAppSelector((s) => s.settings.theme) === "dark";
  return manual ?? (dark ? "night" : "day");
}
