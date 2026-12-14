import { acquireFilter, filterKey, releaseFilter, type FilterBox, type MapSpec } from "@/components/glass/glassFilters";
import { glassConfig, glassLevel, onGlassConfig } from "@/components/glass/glassConfig";
import { rememberMap, startWarmup } from "@/components/glass/glassWarmup";

/* Every mounted glass shares one ResizeObserver and one IntersectionObserver. The backdrop-filter is written straight
 * to the element (no React render): plain blur while a list behind it scrolls, while the glass itself is resizing and
 * while its screen is still opening, the refracting url(#filter) once things are still, nothing while off screen.
 * Map drawing and filter setup run one glass at a time in idle time, never inside an opening animation. */

/** Maps are drawn at this share of the element size (smooth gradients, the filter stretches them back). */
const MAP_RES = 0.5;
/** Map canvases are rounded to this step in map px. */
const MAP_STEP = 4;
/** Plain blur this long after a glass first appears: its screen is usually still animating in. */
const MOUNT_SETTLE_MS = 450;
/** Still time after the last scroll before the refraction comes back. */
const SCROLL_SETTLE_MS = 250;
/** Still time after the last size change before a new filter is made (no filter per animation frame). */
const RESIZE_SETTLE_MS = 150;
/** Glass this far outside the viewport keeps its filter, so scrolling into view never shows a frame without it. */
const VISIBLE_MARGIN = "120px";

export interface GlassOptions {
  /** CSS length inside blur(). */
  blur: string;
  scale?: number;
  chroma?: number;
  /** Same corner radius in px for all four corners; read from the computed style when left out. */
  radius?: number;
  enabled: boolean;
  /** Bright / dark rim light along the edge (CSS only, also shown while the backdrop is off). */
  rim?: boolean;
}

interface Entry extends GlassOptions {
  el: HTMLElement;
  width: number;
  height: number;
  visible: boolean;
  resizing: boolean;
  resizeTimer: number;
  /** Filter this glass holds a reference to. */
  held: string | null;
  filterId: string | null;
  token: number;
}

const entries = new Map<Element, Entry>();
let scrolling = false;
let scrollTimer = 0;
/** Glasses waiting for their filter; worked off in idle time. */
const queue = new Set<Entry>();
let pumping = false;

function write(entry: Entry) {
  const { el } = entry;
  let value = "none";
  if (entry.enabled && entry.visible) {
    const base = `blur(${entry.blur}) saturate(${glassConfig().saturate})`;
    value = entry.filterId && !scrolling && !entry.resizing ? `url(#${entry.filterId}) ${base}` : base;
  }
  if (el.style.backdropFilter === value) return;
  el.style.backdropFilter = value;
  el.style.setProperty("-webkit-backdrop-filter", value);
}

function release(entry: Entry) {
  if (entry.held) releaseFilter(entry.held);
  entry.held = null;
  entry.filterId = null;
}

const radiusPx = (raw: string, side: number) => {
  const value = parseFloat(raw) || 0;
  return raw.trim().split(" ")[0].endsWith("%") ? (value / 100) * side : value;
};

function radiiOf(entry: Entry): [number, number, number, number] {
  if (entry.radius !== undefined) return [entry.radius, entry.radius, entry.radius, entry.radius];
  const style = getComputedStyle(entry.el);
  const side = Math.min(entry.width, entry.height);
  return [
    style.borderTopLeftRadius,
    style.borderTopRightRadius,
    style.borderBottomRightRadius,
    style.borderBottomLeftRadius,
  ].map((raw) => Math.round(Math.min(side / 2, radiusPx(raw || "0px", side)))) as [number, number, number, number];
}

/** Picks the filter for the current size, radii and quality; the old one is let go once the new one is in. */
function refresh(entry: Entry) {
  const cfg = glassConfig();
  const radii = radiiOf(entry);
  const short = Math.min(entry.width, entry.height);
  const level = glassLevel(entry.width, entry.height, Math.max(...radii));
  if (!entry.enabled || !level.refraction) {
    release(entry);
    return write(entry);
  }
  const mapSide = (px: number) => Math.max(MAP_STEP, Math.round((px * MAP_RES) / MAP_STEP) * MAP_STEP);
  const spec: MapSpec = {
    width: mapSide(entry.width),
    height: mapSide(entry.height),
    radii: radii.map((r) => Math.round(r * MAP_RES)) as MapSpec["radii"],
    border: cfg.border,
    mapBlur: Math.max(1, Math.round(Math.min(cfg.maxMapBlur, short * cfg.rimSoftness) * MAP_RES)),
  };
  rememberMap(spec);
  const box: FilterBox = { width: Math.ceil(entry.width), height: Math.ceil(entry.height) };
  // Bending follows the element size: a small pill gets a few px, a big panel at most maxScale
  const scale = entry.scale ?? Math.round(Math.sign(cfg.strength) * Math.min(cfg.maxScale, Math.abs(cfg.strength) * short));
  const chroma = entry.chroma ?? Math.round(Math.min(cfg.maxChroma, Math.abs(scale) * level.chroma) * 10) / 10;
  const scales = chroma ? [scale, scale + chroma, scale + chroma * 2] : [scale];
  const key = filterKey(spec, box, scales);
  if (key === entry.held) return write(entry);
  const token = ++entry.token;
  void acquireFilter(spec, box, scales).then((id) => {
    if (entry.token !== token || !entries.has(entry.el)) return releaseFilter(key);
    if (entry.held) releaseFilter(entry.held);
    entry.held = key;
    entry.filterId = id;
    write(entry);
  });
}

/** Works the queue off in idle slices, one glass per slice when the frame is busy. */
function pump(deadline: IdleDeadline) {
  for (const entry of queue) {
    queue.delete(entry);
    if (entries.has(entry.el)) refresh(entry);
    if (deadline.timeRemaining() < 4) break;
  }
  pumping = queue.size > 0;
  if (pumping) requestIdleCallback(pump, { timeout: 500 });
}

function schedule(entry: Entry) {
  queue.add(entry);
  if (pumping) return;
  pumping = true;
  requestIdleCallback(pump, { timeout: 500 });
}

const resizeObserver = new ResizeObserver((records) => {
  for (const record of records) {
    const entry = entries.get(record.target);
    if (!entry) continue;
    const box = record.borderBoxSize?.[0];
    const width = box ? box.inlineSize : record.contentRect.width;
    const height = box ? box.blockSize : record.contentRect.height;
    if (Math.abs(width - entry.width) < 0.5 && Math.abs(height - entry.height) < 0.5) continue;
    const first = entry.width === 0;
    entry.width = width;
    entry.height = height;
    // Layout is clean inside the observer, so the computed style read here costs nothing extra
    if (first) applyRim(entry);
    // Opening / growing / shrinking glass keeps plain blur until it settles, then gets one filter for the final size
    window.clearTimeout(entry.resizeTimer);
    if (!entry.resizing) {
      entry.resizing = true;
      write(entry);
    }
    entry.resizeTimer = window.setTimeout(
      () => {
        entry.resizing = false;
        write(entry);
        schedule(entry);
      },
      first ? MOUNT_SETTLE_MS : RESIZE_SETTLE_MS,
    );
  }
});

const visibilityObserver = new IntersectionObserver(
  (records) => {
    for (const record of records) {
      const entry = entries.get(record.target);
      if (!entry || entry.visible === record.isIntersecting) continue;
      entry.visible = record.isIntersecting;
      write(entry);
    }
  },
  { rootMargin: VISIBLE_MARGIN },
);

/** A list is scrolling behind the glass: plain blur until it has been still for SCROLL_SETTLE_MS. */
function onScroll() {
  if (entries.size === 0) return;
  window.clearTimeout(scrollTimer);
  scrollTimer = window.setTimeout(() => {
    scrolling = false;
    entries.forEach(write);
  }, SCROLL_SETTLE_MS);
  if (scrolling) return;
  scrolling = true;
  entries.forEach(write);
}

document.addEventListener("scroll", onScroll, { capture: true, passive: true });

onGlassConfig(() => entries.forEach(schedule));
startWarmup(MAP_STEP);

/** Rim light is an ::after layer (index.css .glass-rim); it needs a positioned box to sit on. */
function applyRim(entry: Entry) {
  const on = entry.rim === true;
  entry.el.classList.toggle("glass-rim", on);
  if (on && entry.width > 0 && getComputedStyle(entry.el).position === "static") entry.el.style.position = "relative";
}

export function mountGlass(el: HTMLElement, options: GlassOptions) {
  const entry: Entry = {
    ...options,
    el,
    width: 0,
    height: 0,
    visible: true,
    resizing: false,
    resizeTimer: 0,
    held: null,
    filterId: null,
    token: 0,
  };
  entries.set(el, entry);
  // CEF corner clip of blurred layers (index.css)
  el.classList.add("tgi-glass");
  if (options.rim) el.classList.add("glass-rim");
  write(entry);
  resizeObserver.observe(el);
  visibilityObserver.observe(el);
  return {
    update: (next: GlassOptions) => {
      const changed =
        next.radius !== entry.radius ||
        next.scale !== entry.scale ||
        next.chroma !== entry.chroma ||
        next.enabled !== entry.enabled;
      const rimChanged = next.rim !== entry.rim;
      Object.assign(entry, next);
      if (rimChanged) applyRim(entry);
      if (changed) schedule(entry);
      write(entry);
    },
    unmount: () => {
      resizeObserver.unobserve(el);
      visibilityObserver.unobserve(el);
      window.clearTimeout(entry.resizeTimer);
      queue.delete(entry);
      entries.delete(el);
      entry.token++;
      release(entry);
    },
  };
}
