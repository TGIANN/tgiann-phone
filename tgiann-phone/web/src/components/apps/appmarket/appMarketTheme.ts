import { useAppSelector } from "@/app/hooks";
import { registerAppTheme, type AppTheme } from "@/components/appTheme";

export const STORE_BLUE = "#0089ff";
export const STORE_PILL = "#2a67eb";
export const STAR = "#fbbc05";

export interface StoreTheme {
  dark: boolean;
  bg: string;
  text: string;
  muted: string;
  /** Rating chip and card fill. */
  card: string;
  /** Round header buttons (bell, back, more). */
  button: string;
  buttonShadow: string;
  /** Outlined chips on the detail screen. */
  border: string;
  divider: string;
  nav: string;
  navShadow: string;
  navActive: string;
  sheet: string;
  input: string;
  press: string;
}

const THEMES: Record<"dark" | "light", StoreTheme> = {
  light: {
    dark: false,
    bg: "#f5f6f8",
    text: "#1a1a1a",
    muted: "#6b7280",
    card: "#ffffff",
    button: "#ffffff",
    buttonShadow: "none",
    border: "#e1e3e8",
    divider: "rgba(17,17,17,0.08)",
    nav: "#fcfcfc",
    navShadow: "0 calc(var(--u) * 6) calc(var(--u) * 20) rgba(37,99,235,0.25)",
    navActive: "rgba(0,137,255,0.1)",
    sheet: "#ffffff",
    input: "#f5f6f8",
    press: "rgba(17,17,17,0.05)",
  },
  dark: {
    dark: true,
    bg: "#0f1115",
    text: "#ffffff",
    muted: "#6b7280",
    card: "#16181d",
    button: "#16181d",
    buttonShadow: "inset 0 calc(var(--u) * 4) calc(var(--u) * 12) rgba(255,255,255,0.25)",
    border: "#2c2f36",
    divider: "rgba(255,255,255,0.08)",
    nav: "#1b1d22",
    navShadow: "0 calc(var(--u) * 6) calc(var(--u) * 20) rgba(22,24,29,0.25)",
    navActive: "rgba(0,137,255,0.1)",
    sheet: "#1f2228",
    input: "#16181d",
    press: "rgba(255,255,255,0.06)",
  },
};

const overlay = (t: StoreTheme): AppTheme => ({
  bg: t.sheet,
  text: t.text,
  muted: t.muted,
  button: t.dark ? "#2c2f36" : "#f0f1f4",
  divider: t.divider,
  accent: STORE_BLUE,
});

registerAppTheme("appmarket", overlay(THEMES.dark));

/** App Market palette for the phone theme; sheets, dialogs and menus read it through the "appmarket" key. */
export function useStoreTheme(): StoreTheme {
  const mode = useAppSelector((s) => s.settings.theme) === "dark" ? "dark" : "light";
  const t = THEMES[mode];
  registerAppTheme("appmarket", overlay(t));
  return t;
}
