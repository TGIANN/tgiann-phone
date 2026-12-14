import { useContext } from "react";
import { useAppSelector } from "@/app/hooks";
import { SocialAdapterContext } from "@/components/social/SocialContext";

export interface SocialTheme {
  bg: string;
  card: string;
  text: string;
  /** Post body copy (a step softer than names). */
  body: string;
  muted: string;
  divider: string;
  accent: string;
  /** Chip / secondary button fill. */
  chip: string;
  /** Input and round icon button fill. */
  input: string;
  /** Row hover and press tint. */
  hover: string;
  /** Primary light-on-dark pill (Figma "Follow"/"New Post"). */
  pill: string;
  pillText: string;
  danger: string;
}

export const SOCIAL_DEFAULT_ACCENT = "#1d9bf0";

const THEMES = {
  dark: {
    bg: "#1e1e1e",
    card: "#2a2a2a",
    text: "#f7f9f9",
    body: "rgba(255,255,255,0.7)",
    muted: "#8b98a5",
    divider: "rgba(255,255,255,0.1)",
    chip: "#3f3f3f",
    input: "#323232",
    hover: "rgba(255,255,255,0.04)",
    pill: "#f7f9f9",
    pillText: "#15202b",
    danger: "#f4212e",
  },
  light: {
    bg: "#f2f2f2",
    card: "#ffffff",
    text: "#15202b",
    body: "rgba(21,32,43,0.85)",
    muted: "#536471",
    divider: "rgba(0,0,0,0.08)",
    chip: "#e5e5e5",
    input: "#ebebeb",
    hover: "rgba(0,0,0,0.03)",
    pill: "#15202b",
    pillText: "#ffffff",
    danger: "#f4212e",
  },
};

/** Social skin for the phone's light/dark theme, accent from the adapter. */
export function useSocialTheme(): SocialTheme {
  const theme = useAppSelector((s) => s.settings.theme);
  const adapter = useContext(SocialAdapterContext);
  return { ...THEMES[theme], accent: adapter?.accent ?? SOCIAL_DEFAULT_ACCENT };
}
