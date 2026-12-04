import "@fontsource-variable/inter";
import "@fontsource-variable/nunito";
import "@fontsource-variable/playfair-display";
import "@fontsource-variable/oswald";
import "@fontsource-variable/jetbrains-mono";
import "@fontsource-variable/roboto-slab";
import { DEFAULT_WALLPAPER, getWallpaper, type WallpaperDef } from "@/lib/wallpapers";
import { luminance, mixHex } from "@/components/appIcons/iconColor";

/* Lock screens: each one has its wallpaper, the home screen paired with it, the clock style and its
   widgets. The account keeps several and shows the active one. */

export type ClockFont = "inter" | "rounded" | "serif" | "condensed" | "mono" | "slab";

/** Variable clock fonts with the weight range each one covers. */
export const CLOCK_FONTS: Record<ClockFont, { family: string; min: number; max: number }> = {
  inter: { family: "'Inter Variable', sans-serif", min: 100, max: 900 },
  rounded: { family: "'Nunito Variable', sans-serif", min: 200, max: 1000 },
  serif: { family: "'Playfair Display Variable', serif", min: 400, max: 900 },
  condensed: { family: "'Oswald Variable', sans-serif", min: 200, max: 700 },
  mono: { family: "'JetBrains Mono Variable', monospace", min: 100, max: 800 },
  slab: { family: "'Roboto Slab Variable', serif", min: 100, max: 900 },
};

export const CLOCK_COLORS = ["#ffffff", "#ffd60a", "#ff9f0a", "#ff6b6b", "#ff8cc6", "#bf8cff", "#7aa7ff", "#64d2ff", "#5ee0a0"];
/** Two stop clock gradients (top to bottom). */
export const CLOCK_GRADIENTS: [string, string][] = [
  ["#ffffff", "#7aa7ff"],
  ["#fbc2eb", "#a18cd1"],
  ["#f6d365", "#fd8a65"],
  ["#84fab0", "#8fd3f4"],
  ["#5ee7df", "#b490ca"],
  ["#ff9a9e", "#fecfef"],
  ["#ffd60a", "#ff6b6b"],
  ["#64d2ff", "#5e5ce6"],
  ["#5ee0a0", "#ffd60a"],
];
/** Home screen Color / Gradient presets. */
export const HOME_COLORS = ["#1c1c1e", "#3a3a3c", "#0a84ff", "#5e5ce6", "#bf5af2", "#ff375f", "#ff9f0a", "#30d158", "#64d2ff"];
export const GLASS_OPACITY_MIN = 0.15;
export const GLASS_OPACITY_MAX = 0.85;

export const CLOCK_SIZE_MIN = 0.8;
export const CLOCK_SIZE_MAX = 1.6;
export const LOCK_WIDGET_SLOTS = 4;
export const MAX_LOCK_SCREENS = 8;

export interface LockClock {
  font: ClockFont;
  weight: number;
  /** Hex color. */
  color: string;
  /** Second gradient stop; null = one solid color. */
  color2: string | null;
  /** Glass clock: the color turns translucent and lets the wallpaper through. */
  glass: boolean;
  /** How much of the color a glass clock keeps. */
  glassOpacity: number;
  /** Font size scale. */
  size: number;
  /** "stack" = hours over minutes at the left, "center" = one line across the top. */
  layout: "stack" | "center";
}

export interface LockWallpaper {
  id: string;
  /** Photo url when id is "custom". */
  custom?: string;
}

export interface LockHome {
  /** "same" = paired with the lock wallpaper, "color" / "gradient" = drawn from `color`, "own" = its own wallpaper. */
  mode: "same" | "color" | "gradient" | "own";
  color: string;
  /** Legibility blur over the home wallpaper. */
  blur: boolean;
  id?: string;
  custom?: string;
}

export interface LockScreenConfig {
  id: string;
  wallpaper: LockWallpaper;
  home: LockHome;
  clock: LockClock;
  /** Inline widget id beside the date, and the row under the clock as "<id>.<size>" (lib/lockWidgets). */
  widgets: { inline: string | null; slots: string[] };
}

export const DEFAULT_CLOCK: LockClock = { font: "inter", weight: 400, color: "#ffffff", color2: null, glass: false, glassOpacity: 0.5, size: 1, layout: "stack" };
export const DEFAULT_HOME: LockHome = { mode: "same", blur: true, color: "#5e5ce6" };

const newId = () => Math.random().toString(36).slice(2, 10);

export function newLockScreen(wallpaper: LockWallpaper = { id: DEFAULT_WALLPAPER }): LockScreenConfig {
  return { id: newId(), wallpaper, home: { ...DEFAULT_HOME }, clock: { ...DEFAULT_CLOCK }, widgets: { inline: null, slots: [] } };
}

/** The active lock screen; the first one when the id is stale. */
export function activeLockOf(list: LockScreenConfig[], id: string): LockScreenConfig {
  return list.find((l) => l.id === id) ?? list[0] ?? newLockScreen();
}

export const lockWallpaperDef = (lock: LockScreenConfig, tgiAvatar: string): WallpaperDef => getWallpaper(lock.wallpaper.id, lock.wallpaper.custom ?? "", tgiAvatar);

const colorDefs = new Map<string, WallpaperDef>();

/** Plain color or a gradient made from it, one def per look so effects keyed on it settle. */
function colorDef(color: string, gradient: boolean): WallpaperDef {
  const bg = gradient ? `linear-gradient(180deg, ${mixHex(color, "#ffffff", 0.35)} 0%, ${color} 45%, ${mixHex(color, "#000000", 0.6)} 100%)` : color;
  let def = colorDefs.get(bg);
  if (!def) {
    const tone = luminance(color) > 0.6 ? "dark" : "light";
    def = { type: "css", bg, tone: { top: tone, body: tone } };
    colorDefs.set(bg, def);
  }
  return def;
}

/** Home screen wallpaper of a lock screen; "same" reuses the lock wallpaper. */
export function homeWallpaperDef(lock: LockScreenConfig, tgiAvatar: string): WallpaperDef {
  const home = lock.home;
  if (home.mode === "color" || home.mode === "gradient") return colorDef(home.color, home.mode === "gradient");
  if (home.mode === "own" && home.id) return getWallpaper(home.id, home.custom ?? "", tgiAvatar);
  return lockWallpaperDef(lock, tgiAvatar);
}

/** Clamps a weight into the font's range. */
export const clockWeight = (clock: LockClock) => Math.min(CLOCK_FONTS[clock.font].max, Math.max(CLOCK_FONTS[clock.font].min, clock.weight));

const HEX = /^#[0-9a-fA-F]{6}$/;
const str = (value: unknown, max: number) => (typeof value === "string" && value.length > 0 && value.length <= max ? value : undefined);
const num = (value: unknown, min: number, max: number, fallback: number) => (typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback);

/** Lock screens from the saved settings; broken entries are dropped, an empty list gives one default. */
export function readLockScreens(raw: unknown): LockScreenConfig[] {
  const list: LockScreenConfig[] = [];
  for (const item of Array.isArray(raw) ? raw.slice(0, MAX_LOCK_SCREENS) : []) {
    if (!item || typeof item !== "object") continue;
    const r = item as Record<string, Record<string, unknown> | unknown>;
    const w = (r.wallpaper ?? {}) as Record<string, unknown>;
    const h = (r.home ?? {}) as Record<string, unknown>;
    const c = (r.clock ?? {}) as Record<string, unknown>;
    const g = (r.widgets ?? {}) as Record<string, unknown>;
    const font = (str(c.font, 16) ?? "inter") as ClockFont;
    list.push({
      id: str(r.id, 16) ?? newId(),
      wallpaper: { id: str(w.id, 40) ?? DEFAULT_WALLPAPER, custom: str(w.custom, 500) },
      home: {
        mode: h.mode === "own" || h.mode === "color" || h.mode === "gradient" ? h.mode : "same",
        blur: h.blur === true,
        color: typeof h.color === "string" && HEX.test(h.color) ? h.color : DEFAULT_HOME.color,
        id: str(h.id, 40),
        custom: str(h.custom, 500),
      },
      clock: {
        font: font in CLOCK_FONTS ? font : "inter",
        weight: num(c.weight, 100, 1000, DEFAULT_CLOCK.weight),
        color: typeof c.color === "string" && HEX.test(c.color) ? c.color : DEFAULT_CLOCK.color,
        color2: typeof c.color2 === "string" && HEX.test(c.color2) ? c.color2 : null,
        glass: c.glass === true,
        glassOpacity: num(c.glassOpacity, GLASS_OPACITY_MIN, GLASS_OPACITY_MAX, DEFAULT_CLOCK.glassOpacity),
        size: num(c.size, CLOCK_SIZE_MIN, CLOCK_SIZE_MAX, 1),
        layout: c.layout === "center" ? "center" : "stack",
      },
      widgets: {
        inline: str(g.inline, 24) ?? null,
        slots: (Array.isArray(g.slots) ? g.slots : []).slice(0, LOCK_WIDGET_SLOTS).filter((x): x is string => str(x, 24) !== undefined),
      },
    });
  }
  return list.length ? list : [newLockScreen()];
}
