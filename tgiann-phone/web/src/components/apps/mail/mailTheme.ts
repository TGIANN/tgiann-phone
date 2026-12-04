import { useAppSelector } from "@/app/hooks";
import { registerAppTheme, type AppTheme } from "@/components/appTheme";
import type { ListTheme } from "@/components/common/listTheme";

export const MAIL_ACCENT = "#0089ff";

export interface MailTheme {
  dark: boolean;
  /** Grouped screens (Mailboxes). Hex: the scroll edge tints it. */
  bg: string;
  /** Plain list and message screens. Hex. */
  page: string;
  card: string;
  text: string;
  muted: string;
  faint: string;
  divider: string;
  accent: string;
  /** Round header / toolbar controls. */
  button: string;
  buttonIcon: string;
  buttonShadow: string;
  /** Text fields, search, secondary chips. */
  field: string;
  hover: string;
  danger: string;
  /** Compose and add-account surfaces (solid sheet colors). */
  sheet: string;
  /** Floating suggestion list over the sheet. */
  popover: string;
  popoverShadow: string;
}

const LIGHT: MailTheme = {
  dark: false,
  bg: "#f5f6f8",
  page: "#ffffff",
  card: "#ffffff",
  text: "#1a1a1a",
  muted: "#6b7280",
  faint: "#9ca3af",
  divider: "rgba(17,17,17,0.08)",
  accent: MAIL_ACCENT,
  button: "#ffffff",
  buttonIcon: "#1a1a1a",
  buttonShadow: "0 calc(var(--u) * 2) calc(var(--u) * 10) rgba(0,0,0,0.1)",
  field: "#f0f1f4",
  hover: "rgba(0,0,0,0.04)",
  danger: "#ff3b30",
  sheet: "#ffffff",
  popover: "#ffffff",
  popoverShadow: "0 calc(var(--u) * 8) calc(var(--u) * 24) rgba(0,0,0,0.14)",
};

const DARK: MailTheme = {
  dark: true,
  bg: "#0f1115",
  page: "#0f1115",
  card: "#16181d",
  text: "#ffffff",
  muted: "#8b919c",
  faint: "#5b616b",
  divider: "rgba(255,255,255,0.08)",
  accent: MAIL_ACCENT,
  button: "#1b1e24",
  buttonIcon: "#ffffff",
  buttonShadow: "inset 0 calc(var(--u) * 1) 0 rgba(255,255,255,0.08), 0 calc(var(--u) * 4) calc(var(--u) * 12) rgba(0,0,0,0.35)",
  field: "#1b1e24",
  hover: "rgba(255,255,255,0.05)",
  danger: "#ff453a",
  sheet: "#1f2228",
  popover: "#2a2e35",
  popoverShadow: "0 calc(var(--u) * 10) calc(var(--u) * 30) rgba(0,0,0,0.5)",
};

const MENU_RADIUS = "calc(var(--u) * 14)";

const OVERLAYS: Record<"dark" | "light", AppTheme> = {
  light: {
    bg: LIGHT.sheet,
    text: LIGHT.text,
    muted: LIGHT.muted,
    button: LIGHT.field,
    divider: LIGHT.divider,
    accent: MAIL_ACCENT,
    menu: { bg: "#ffffff", text: LIGHT.text, muted: LIGHT.muted, danger: LIGHT.danger, hover: "rgba(0,0,0,0.05)", divider: LIGHT.divider, radius: MENU_RADIUS, shadow: "0 calc(var(--u) * 8) calc(var(--u) * 24) rgba(0,0,0,0.14)" },
  },
  dark: {
    bg: DARK.sheet,
    text: DARK.text,
    muted: DARK.muted,
    button: "#2a2e35",
    divider: DARK.divider,
    accent: MAIL_ACCENT,
    menu: { bg: "#1f2228", text: DARK.text, muted: DARK.muted, danger: DARK.danger, hover: "rgba(255,255,255,0.06)", divider: DARK.divider, radius: MENU_RADIUS, shadow: "0 calc(var(--u) * 10) calc(var(--u) * 30) rgba(0,0,0,0.55)" },
  },
};

registerAppTheme("mail", OVERLAYS.dark);

/** Mail colors for the phone light/dark theme; also points the "mail" overlay skin (sheets, dialogs, menus) at the same mode. */
export function useMailTheme(): MailTheme {
  const mode = useAppSelector((s) => s.settings.theme) === "dark" ? "dark" : "light";
  registerAppTheme("mail", OVERLAYS[mode]);
  return mode === "dark" ? DARK : LIGHT;
}

export function mailListTheme(t: MailTheme): ListTheme {
  return { card: t.card, text: t.text, muted: t.muted, divider: t.divider, hover: t.hover, danger: t.danger };
}
