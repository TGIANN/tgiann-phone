import { registerAppTheme } from "@/components/appTheme";
import type { ListTheme } from "@/components/common/listTheme";

export const DL = {
  bg: "#0f1115",
  card: "#16181d",
  sheet: "#1f2228",
  text: "#ffffff",
  muted: "#b3b8c2",
  faint: "rgba(255,255,255,0.45)",
  divider: "rgba(255,255,255,0.07)",
  border: "rgba(255,255,255,0.08)",
  field: "rgba(255,255,255,0.06)",
  fieldFocus: "rgba(255,255,255,0.35)",
  hover: "rgba(255,255,255,0.05)",
  button: "rgba(255,255,255,0.08)",
  accent: "#0a84ff",
  danger: "#ff453a",
  dangerTint: "rgba(255,69,58,0.14)",
  success: "#30d158",
  successTint: "rgba(48,209,88,0.14)",
  glow: "rgba(10,132,255,0.10)",
} as const;

export const DEVICE_LOCK_THEME = "deviceLock";

registerAppTheme(DEVICE_LOCK_THEME, { bg: DL.sheet, text: DL.text, muted: DL.muted, button: DL.button, divider: DL.border, accent: DL.accent });

export const DEVICE_LOCK_LIST: ListTheme = { card: DL.card, text: DL.text, muted: DL.muted, divider: DL.divider, hover: DL.hover, danger: DL.danger };
