/* TGI Glass settings. Read outside React by the glass runtime; components never re-render on a change, the
 * runtime rewrites every mounted glass instead. */

export type GlassQuality = "auto" | "high" | "low" | "off";

export interface GlassConfig {
  /** Rim displacement as a share of the element's shorter side. Negative pulls the backdrop inward like a convex lens. */
  strength: number;
  /** Cap on the displacement in px: big panels keep a thin bending rim and a flat frosted middle. */
  maxScale: number;
  /** Extra displacement per color channel (R, G, B) as a share of the displacement. 0 skips the color split (cheaper). */
  chroma: number;
  /** Cap on that extra displacement per channel in px. */
  maxChroma: number;
  /** Undistorted center inset, as a fraction of the shorter side. */
  border: number;
  /** Softness of the edge between the flat center and the bending rim, as a share of the shorter side. */
  rimSoftness: number;
  /** Cap on that softness in px. */
  maxMapBlur: number;
  saturate: number;
  /** high = refraction + color split, low = refraction only, off = plain blur, auto = picks by GPU and size. */
  quality: GlassQuality;
}

const DEFAULTS: GlassConfig = {
  strength: -0.4,
  maxScale: 40,
  chroma: 0.3,
  maxChroma: 6,
  border: 0.05,
  rimSoftness: 0.15,
  maxMapBlur: 10,
  saturate: 1.5,
  quality: "auto",
};

let config = DEFAULTS;
const listeners = new Set<() => void>();

export const glassConfig = () => config;

export function setGlassConfig(patch: Partial<GlassConfig>) {
  config = { ...config, ...patch };
  listeners.forEach((listener) => listener());
}

export function onGlassConfig(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

let software: boolean | null = null;

/** Software rendering (SwiftShader / llvmpipe): SVG refraction would cost seconds per frame there. */
function softwareRendered(): boolean {
  if (software !== null) return software;
  software = false;
  const gl = document.createElement("canvas").getContext("webgl");
  if (!gl) return software;
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const renderer = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
  software = /swiftshader|llvmpipe|software/i.test(renderer);
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return software;
}

/** Share of the phone screen above which a glass is a full-screen material: plain frost, no bending. */
const MATERIAL_AREA = 0.4;
/** Share of the phone screen above which auto quality drops the color split. */
const LARGE_AREA = 0.15;
/** Shorter side in px under which bending is invisible noise. */
const MIN_SIDE = 20;

/** Phone screen height in design units (--u), see index.css. */
const SCREEN_UNITS_H = 844;

let screenWidth = 0;
let screenHeight = 0;
let screenWatch: ResizeObserver | null = null;

/** Phone screen size, kept by an observer so no glass forces a layout to read it. */
function watchScreen() {
  if (screenWatch) return;
  const screen = document.querySelector<HTMLElement>(".phone-root");
  if (!screen) return;
  screenWatch = new ResizeObserver(([record]) => {
    const box = record.borderBoxSize?.[0];
    screenWidth = box ? box.inlineSize : record.contentRect.width;
    screenHeight = box ? box.blockSize : record.contentRect.height;
  });
  screenWatch.observe(screen);
  screenWidth = screen.offsetWidth;
  screenHeight = screen.offsetHeight;
}

function screenArea() {
  watchScreen();
  return screenWidth * screenHeight || window.innerWidth * window.innerHeight;
}

/** px per --u, 0 while the phone is not mounted yet. */
export function unitPx() {
  watchScreen();
  return screenHeight / SCREEN_UNITS_H;
}

export interface GlassLevel {
  refraction: boolean;
  chroma: number;
}

/**
 * What one glass gets under the current quality. Only floating controls bend light: full-screen layers and square
 * edge-to-edge bars (tab bars, camera panel) stay plain frosted material.
 */
export function glassLevel(width: number, height: number, maxRadius: number): GlassLevel {
  const quality = config.quality === "auto" && softwareRendered() ? "off" : config.quality;
  if (quality === "off" || maxRadius < 1 || Math.min(width, height) < MIN_SIDE) return { refraction: false, chroma: 0 };
  const share = (width * height) / screenArea();
  if (share > MATERIAL_AREA) return { refraction: false, chroma: 0 };
  if (quality === "low" || (quality === "auto" && share > LARGE_AREA)) return { refraction: true, chroma: 0 };
  return { refraction: true, chroma: config.chroma };
}
