import { useAppSelector } from "@/app/hooks";
import type { SegmentedTheme } from "@/components/common/Segmented";

const ON_PAGE: Record<"dark" | "light", SegmentedTheme> = {
  dark: { track: "#16181d", thumb: "#2e323a", text: "#b3b8c2", activeText: "#ffffff", hoverText: "#ffffff" },
  light: { track: "rgba(17,17,17,0.06)", thumb: "#ffffff", text: "#6b7280", activeText: "#1a1a1a", hoverText: "#1a1a1a" },
};

const ON_CARD: Record<"dark" | "light", SegmentedTheme> = {
  dark: { track: "rgba(255,255,255,0.06)", thumb: "#3a3e47", text: "#b3b8c2", activeText: "#ffffff", hoverText: "#ffffff" },
  light: { track: "#eef0f3", thumb: "#ffffff", text: "#6b7280", activeText: "#1a1a1a", hoverText: "#1a1a1a" },
};

/** Segmented control skin that follows the phone theme, for the page background or inside a card. */
export function useSetupSegmented(onCard = false): SegmentedTheme {
  const theme = useAppSelector((s) => s.settings.theme);
  return (onCard ? ON_CARD : ON_PAGE)[theme];
}
