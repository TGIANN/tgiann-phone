import { useAppSelector } from "@/app/hooks";

/** Tooltip colours per phone theme: dark grey capsule on dark, white capsule on light. */
export const TOOLTIP_LOOK = {
  dark: { bg: "#2c2c2e", text: "#ffffff", muted: "rgba(235,235,245,0.6)", ring: "rgba(255,255,255,0.12)", shadow: "rgba(0,0,0,0.45)" },
  light: { bg: "#ffffff", text: "#1c1c1e", muted: "rgba(60,60,67,0.6)", ring: "rgba(0,0,0,0.08)", shadow: "rgba(0,0,0,0.18)" },
};

export const useTooltipLook = () => TOOLTIP_LOOK[useAppSelector((s) => s.settings.theme) === "dark" ? "dark" : "light"];
