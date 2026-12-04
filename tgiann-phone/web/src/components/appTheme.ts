import { useAppSelector } from "@/app/hooks";
import { useSettingsTheme } from "@/components/apps/settings/theme";

/** Dropdown menu skin (shadcn DropdownMenu with `theme="<key>"`). */
export interface AppMenuTheme {
  bg: string;
  text: string;
  muted: string;
  danger: string;
  /** Highlighted row fill. */
  hover: string;
  divider: string;
  /** CSS length, e.g. "calc(var(--u) * 12)". */
  radius?: string;
  /** CSS box-shadow. */
  shadow?: string;
}

/** Skin shared by the overlays (sheets, dialogs, pickers, menus) of one app. */
export interface AppTheme {
  /** Card background. */
  bg: string;
  text: string;
  muted: string;
  /** Close button and secondary control fill. */
  button: string;
  divider: string;
  /** Default action color in dialogs. */
  accent: string;
  menu?: AppMenuTheme;
}

const registry = new Map<string, AppTheme>();

/** Apps with their own skin register a key once; overlays pick it up with `theme="<key>"`. */
export function registerAppTheme(key: string, theme: AppTheme) {
  registry.set(key, theme);
}

/** Registered theme for `key`, else the phone's light/dark settings colors. */
export function useAppTheme(key?: string): AppTheme {
  "use no memo";
  const t = useSettingsTheme();
  const registered = key === undefined ? undefined : registry.get(key);
  return (
    registered ?? {
      bg: t.card,
      text: t.text,
      muted: t.muted,
      button: t.bg,
      divider: t.divider,
      accent: "#0089ff",
    }
  );
}

const MENU_RADIUS = "calc(var(--u) * 14)";
const MENU_SHADOW = "0 calc(var(--u) * 8) calc(var(--u) * 24) rgba(0,0,0,0.3)";

const PHONE_MENU: Record<"dark" | "light", Required<AppMenuTheme>> = {
  dark: {
    bg: "#212429",
    text: "#ffffff",
    muted: "#b3b8c2",
    danger: "#ff453a",
    hover: "rgba(0,0,0,0.1)",
    divider: "rgba(255,255,255,0.08)",
    radius: MENU_RADIUS,
    shadow: MENU_SHADOW,
  },
  light: {
    bg: "#ffffff",
    text: "#111111",
    muted: "#6b7280",
    danger: "#ff453a",
    hover: "rgba(0,0,0,0.1)",
    divider: "rgba(0,0,0,0.08)",
    radius: MENU_RADIUS,
    shadow: MENU_SHADOW,
  },
};

/** Menu skin of `key`: its `menu` block, else one derived from its overlay colors, else the phone default. */
export function useMenuTheme(key?: string): Required<AppMenuTheme> {
  "use no memo";
  const mode =
    useAppSelector((s) => s.settings.theme) === "dark" ? "dark" : "light";
  const base = PHONE_MENU[mode];
  const registered = key === undefined ? undefined : registry.get(key);
  if (!registered) return base;
  if (registered.menu) return { ...base, ...registered.menu };
  return {
    ...base,
    bg: registered.bg,
    text: registered.text,
    muted: registered.muted,
    divider: registered.divider,
  };
}
