export const EMOJI_FONT = '"Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';

export interface PanelColors {
  bg: string;
  text: string;
  muted: string;
  field: string;
  hover: string;
}

/** Emoji panel skin in the phone's light / dark theme. */
export const panelColors = (dark: boolean): PanelColors => ({
  bg: dark ? "#16181d" : "#ffffff",
  text: dark ? "#ffffff" : "#1a1a1a",
  muted: dark ? "#b3b8c2" : "#6b7280",
  field: dark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)",
  hover: dark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.07)",
});
