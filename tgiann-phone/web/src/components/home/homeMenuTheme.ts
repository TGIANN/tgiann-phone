import type { CSSProperties } from "react";
import { registerAppTheme } from "@/components/appTheme";

const MENU_R = "calc(var(--u) * 20)";

registerAppTheme("home", {
  bg: "rgba(40,42,48,0.92)",
  text: "#ffffff",
  muted: "rgba(255,255,255,0.55)",
  button: "rgba(255,255,255,0.12)",
  divider: "rgba(255,255,255,0.1)",
  accent: "#0a84ff",
  menu: {
    bg: "rgba(40,42,48,0.92)",
    text: "#ffffff",
    muted: "rgba(255,255,255,0.55)",
    danger: "#ff453a",
    hover: "rgba(255,255,255,0.1)",
    divider: "rgba(255,255,255,0.1)",
    radius: MENU_R,
    shadow: "0 calc(var(--u) * 14) calc(var(--u) * 40) rgba(0,0,0,0.35), inset 0 0 0 calc(var(--u) * 0.5) rgba(255,255,255,0.14)",
  },
});

/** Home menu theme key (registered above). */
export const HOME_MENU_THEME = "home";

/** Glass surface for home menus (the backdrop comes from useTgiGlass); a solid fill from the theme when blur is off. */
export function homeMenuGlass(blurFx: boolean): CSSProperties {
  return blurFx ? { background: "rgba(44,46,52,0.62)", clipPath: `inset(0 round ${MENU_R})` } : {};
}

/** TGI Glass blur of the home menus, in u. */
export const HOME_MENU_BLUR = 24;
