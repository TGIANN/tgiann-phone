import { useAppSelector } from "@/app/hooks";

export interface WidgetTheme {
  bg: string;
  text: string;
  muted: string;
  red: string;
  /** Text on the red "today" circle. */
  onRed: string;
  /** Clock face outline, only where the face would melt into the widget. */
  faceRing: string;
}

const THEMES: Record<"dark" | "light", WidgetTheme> = {
  dark: { bg: "#1c1c1e", text: "#ffffff", muted: "rgba(235,235,245,0.6)", red: "#ff453a", onRed: "#ffffff", faceRing: "rgba(0,0,0,0)" },
  light: { bg: "#ffffff", text: "#000000", muted: "rgba(60,60,67,0.6)", red: "#ff3b30", onRed: "#ffffff", faceRing: "rgba(0,0,0,0.1)" },
};

/** System-colored widget skin (calendar, clock) following the phone's light/dark setting. */
export function useWidgetTheme(): WidgetTheme {
  return THEMES[useAppSelector((s) => s.settings.theme) === "light" ? "light" : "dark"];
}
