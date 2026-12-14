import { useAppSelector } from "@/app/hooks";
import type { SegmentedTheme } from "@/components/common/Segmented";

export interface GalleryTheme {
  /** Solid sheet color. */
  sheet: string;
  card: string;
  text: string;
  muted: string;
  accent: string;
  segmented: SegmentedTheme;
}

const THEMES: Record<"dark" | "light", GalleryTheme> = {
  dark: {
    sheet: "#1f2228",
    card: "#282c33",
    text: "#ffffff",
    muted: "#b3b8c2",
    accent: "#0a84ff",
    segmented: { track: "rgba(255,255,255,0.07)", thumb: "#454a53", text: "#b3b8c2", activeText: "#ffffff", hoverText: "#ffffff" },
  },
  light: {
    sheet: "#ffffff",
    card: "#f2f2f7",
    text: "#111111",
    muted: "#6b7280",
    accent: "#007aff",
    segmented: { track: "rgba(17,17,17,0.06)", thumb: "#ffffff", text: "#6b7280", activeText: "#111111", hoverText: "#111111" },
  },
};

export function useGalleryTheme(): GalleryTheme {
  return THEMES[useAppSelector((s) => s.settings.theme) === "light" ? "light" : "dark"];
}
