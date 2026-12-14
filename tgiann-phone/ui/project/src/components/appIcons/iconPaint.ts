import type { CSSProperties } from "react";
import { APP_ICON_COLORS, DARK_GLYPH_SHADOW, DARK_ICON_BG, DARK_ICON_RIM, DARK_ICON_SHEEN, ICON_RIM, ICON_SHEEN } from "@/lib/appIconColors";
import { getAppMeta } from "@/lib/apps";
import { glassFill } from "@/lib/wallpaperGlass";
import { DEFAULT_ICON_TINT, type IconStyle, type IconVariant } from "@/store/settingsSlice";
import { isHexColor, luminance, mixHex } from "@/components/appIcons/iconColor";
import { customIconColors } from "@/components/appIcons/customIconColors";

const colorsOf = (appId: string) => APP_ICON_COLORS[appId] ?? customIconColors(appId);

export type IconLook = "default" | "dark" | "clear-light" | "clear-dark" | "tinted-light" | "tinted-dark";

export function resolveIconLook(style: IconStyle, variant: IconVariant): IconLook {
  if (style === "clear" || style === "tinted") return `${style}-${variant === "dark" ? "dark" : "light"}`;
  return style === "dark" ? "dark" : "default";
}

export interface IconPaint {
  /** Opaque or translucent shell: background longhands, rim and sheen. */
  shell: CSSProperties;
  /** Clear looks: tint laid over the blurred wallpaper when the icon sits on it. */
  glassTint: string | null;
  /** Clear looks: fill used off the wallpaper and while the glass copy is not ready. */
  glassFallback: string | null;
  sheen: string | null;
  rim: string | undefined;
  glyph: string;
  /** Optional glyph fill from top to bottom (Default and Dark looks); `glyph` is the flat fallback. */
  glyphGradient?: readonly [string, string];
  /** Optional soft glyph shadow color, drawn as an offset copy of the glyph path. */
  glyphShadow?: string;
  /** Live calendar tile text colors. */
  weekday: string;
  day: string;
}

const RED = "#FF3B30";
const INK = "#1C1C1E";
const WHITE = "#FFFFFF";
const DARK_SHEEN = "linear-gradient(160deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0) 45%)";

const rim = (edge: number, top: number) => `inset 0 0 0 calc(var(--u)*0.5) rgba(255,255,255,${edge}), inset 0 calc(var(--u)*0.8) calc(var(--u)*0.6) rgba(255,255,255,${top})`;

const isGradient = (bg: string) => bg.includes("gradient(");

function shellOf(bg: string, sheen: string | null, boxShadow: string | undefined): CSSProperties {
  const gradient = isGradient(bg);
  const images = [sheen, gradient ? bg : null].filter(Boolean).join(", ");
  return { backgroundColor: gradient ? undefined : bg, backgroundImage: images || undefined, boxShadow };
}

function accentOf(appId: string): string {
  const accent = colorsOf(appId)?.accent;
  if (accent && isHexColor(accent)) return accent;
  return getAppMeta(appId).gradient.match(/#[0-9a-fA-F]{6}/)?.[0] ?? WHITE;
}

function build(appId: string, look: IconLook, tint: string): IconPaint {
  const base = { glassTint: null, glassFallback: null };
  switch (look) {
    case "dark": {
      const colors = colorsOf(appId);
      const glyph = accentOf(appId);
      const shell = shellOf(DARK_ICON_BG, DARK_ICON_SHEEN, DARK_ICON_RIM);
      const glyphGradient = colors ? ([colors.accentTop, colors.accent] as const) : undefined;
      return { ...base, shell, sheen: DARK_ICON_SHEEN, rim: DARK_ICON_RIM, glyph, glyphGradient, glyphShadow: DARK_GLYPH_SHADOW, weekday: "#FF453A", day: WHITE };
    }
    case "tinted-light": {
      const lum = luminance(tint);
      const deep = mixHex(tint, "#000000", lum > 0.35 ? Math.min(0.5, 0.12 + (lum - 0.35) * 0.9) : 0.08);
      const bg = `linear-gradient(180deg, ${mixHex(deep, WHITE, 0.08)} 0%, ${mixHex(deep, "#000000", 0.08)} 100%)`;
      const sheen = "linear-gradient(160deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0) 50%)";
      const glyph = mixHex(tint, WHITE, 0.8);
      const r = rim(0.16, 0.2);
      return { ...base, shell: shellOf(bg, sheen, r), sheen, rim: r, glyph, weekday: mixHex(tint, WHITE, 0.55), day: glyph };
    }
    case "tinted-dark": {
      const bg = `linear-gradient(180deg, ${mixHex("#252528", tint, 0.07)} 0%, ${mixHex("#121214", tint, 0.04)} 100%)`;
      const glyph = mixHex(tint, WHITE, luminance(tint) < 0.08 ? 0.35 : 0.1);
      const r = rim(0.09, 0.07);
      return { ...base, shell: shellOf(bg, DARK_SHEEN, r), sheen: DARK_SHEEN, rim: r, glyph, weekday: glyph, day: mixHex(tint, WHITE, 0.5) };
    }
    case "clear-light": {
      const sheen = "linear-gradient(160deg, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0.04) 55%, rgba(255,255,255,0.1) 100%)";
      const fallback = "rgba(128,132,138,0.62)";
      const r = rim(0.5, 0.35);
      return { shell: shellOf(fallback, sheen, r), glassTint: "rgba(110,114,120,0.4)", glassFallback: fallback, sheen, rim: r, glyph: "#F4F5F7", weekday: WHITE, day: WHITE };
    }
    case "clear-dark": {
      const sheen = "linear-gradient(160deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0) 50%)";
      const fallback = "rgba(38,38,42,0.8)";
      const r = rim(0.18, 0.12);
      return { shell: shellOf(fallback, sheen, r), glassTint: "rgba(20,20,22,0.62)", glassFallback: fallback, sheen, rim: r, glyph: "#C9CBD0", weekday: "#C9CBD0", day: "#E4E5E9" };
    }
    default: {
      if (appId === "calendar") return { ...base, shell: shellOf(WHITE, null, undefined), sheen: null, rim: undefined, glyph: WHITE, weekday: RED, day: INK };
      const colors = colorsOf(appId);
      const shell = shellOf(colors?.bg ?? getAppMeta(appId).gradient, ICON_SHEEN, ICON_RIM);
      if (!colors) return { ...base, shell, sheen: ICON_SHEEN, rim: ICON_RIM, glyph: WHITE, weekday: RED, day: INK };
      const glyphGradient = [colors.glyph, colors.glyphBottom] as const;
      return { ...base, shell, sheen: ICON_SHEEN, rim: ICON_RIM, glyph: colors.glyph, glyphGradient, glyphShadow: colors.shadow || undefined, weekday: RED, day: INK };
    }
  }
}

const MAX_CACHE = 600;
const cache = new Map<string, IconPaint>();

/** Colors of one app icon in one appearance, computed once per (app, look, tint). */
export function iconPaint(appId: string, look: IconLook, tint: string): IconPaint {
  const t = look === "tinted-light" || look === "tinted-dark" ? (isHexColor(tint) ? tint.toUpperCase() : DEFAULT_ICON_TINT) : "";
  const key = `${appId}|${look}|${t}|${customIconColors(appId)?.bg ?? ""}`;
  let paint = cache.get(key);
  if (!paint) {
    if (cache.size >= MAX_CACHE) cache.clear();
    paint = build(appId, look, t);
    cache.set(key, paint);
  }
  return paint;
}

/** Clear shell on the bare wallpaper: sheen over the tinted, pre-blurred wallpaper patch the icon covers. */
export function clearGlassShell(paint: IconPaint, layers: string[] | null, pos: string): CSSProperties {
  const fill = glassFill(layers, paint.glassTint ?? "transparent", paint.glassFallback ?? "transparent", pos);
  if (!paint.sheen) return { ...fill, boxShadow: paint.rim };
  if (!fill.backgroundImage) return { ...fill, backgroundImage: paint.sheen, boxShadow: paint.rim };
  return {
    ...fill,
    backgroundImage: `${paint.sheen}, ${fill.backgroundImage}`,
    backgroundSize: `100% 100%, ${fill.backgroundSize}`,
    backgroundPosition: `0 0, ${fill.backgroundPosition}`,
    boxShadow: paint.rim,
  };
}
