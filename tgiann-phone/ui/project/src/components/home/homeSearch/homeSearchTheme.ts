import type { SearchFieldTheme } from "@/components/common/SearchField";
import type { EmptyStateTheme } from "@/components/common/EmptyState";

/** HomeSearch sits on the blurred, dimmed wallpaper: always light ink. */
export const HOME_SEARCH_INK = {
  text: "#ffffff",
  muted: "rgba(255,255,255,0.65)",
  divider: "rgba(255,255,255,0.1)",
  hover: "rgba(255,255,255,0.08)",
  topHit: "rgba(255,255,255,0.14)",
};

export const HOME_SEARCH_GLASS = {
  background: "rgba(255,255,255,0.12)",
  boxShadow: "inset 0 0 0 calc(var(--u)*0.5) rgba(255,255,255,0.22), inset 0 calc(var(--u)*1) 0 rgba(255,255,255,0.18)",
};

export const HOME_SEARCH_SEARCH: SearchFieldTheme = {
  bg: "rgba(255,255,255,0.16)",
  text: "#ffffff",
  muted: "rgba(255,255,255,0.75)",
  placeholder: "rgba(255,255,255,0.55)",
  clear: "chip",
  clearBg: "rgba(255,255,255,0.2)",
};

export const HOME_SEARCH_EMPTY: EmptyStateTheme = { chip: "rgba(255,255,255,0.12)", text: "#ffffff", muted: "rgba(255,255,255,0.65)" };
