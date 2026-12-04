import { registerAppTheme, type AppTheme } from "@/components/appTheme";
import { useAppSelector } from "@/app/hooks";

export const KIWITTER_ACCENT = "#1d9bf0";

const MENU_RADIUS = "calc(var(--u) * 14)";

const THEMES: Record<"dark" | "light", AppTheme> = {
  dark: {
    bg: "#1e1e1e",
    text: "#f7f9f9",
    muted: "#8b98a5",
    button: "#323232",
    divider: "rgba(255,255,255,0.1)",
    accent: KIWITTER_ACCENT,
    menu: {
      bg: "#2a2a2a",
      text: "#f7f9f9",
      muted: "#8b98a5",
      danger: "#f4212e",
      hover: "rgba(255,255,255,0.08)",
      divider: "rgba(255,255,255,0.1)",
      radius: MENU_RADIUS,
      shadow:
        "0 calc(var(--u) * 10) calc(var(--u) * 30) rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.06)",
    },
  },
  light: {
    bg: "#f2f2f2",
    text: "#15202b",
    muted: "#536471",
    button: "#ebebeb",
    divider: "rgba(0,0,0,0.08)",
    accent: KIWITTER_ACCENT,
    menu: {
      bg: "#ffffff",
      text: "#0f1419",
      muted: "#536471",
      danger: "#f4212e",
      hover: "rgba(0,0,0,0.05)",
      divider: "rgba(0,0,0,0.08)",
      radius: MENU_RADIUS,
      shadow:
        "0 0 calc(var(--u) * 15) rgba(101,119,134,0.2), 0 0 calc(var(--u) * 3) calc(var(--u) * 1) rgba(101,119,134,0.15)",
    },
  },
};

registerAppTheme("kiwitter", THEMES.dark);

/** Sheets, dialogs and menus of Kiwitter follow the phone light/dark theme: re-registered on every render of the app root. */
export function useKiwitterAppTheme() {
  const theme = useAppSelector((s) => s.settings.theme);
  registerAppTheme("kiwitter", THEMES[theme]);
}
