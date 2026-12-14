import { mapKey, prewarmMap, type MapSpec } from "@/components/glass/glassFilters";
import { unitPx } from "@/components/glass/glassConfig";

/* Learns which displacement maps this player's screens use (stored with the --u they were drawn at) and draws the most
 * used ones in idle time after the phone loads, so opening a glass screen finds its map ready. Plain localStorage:
 * this runs outside React and is only a cache, losing it costs one slower first open. */

const STORAGE_KEY = "phone-glass-maps";
/** Maps drawn ahead per session. */
const WARM_COUNT = 24;
/** Maps remembered (the tail is where new screens climb in from). */
const KEEP_COUNT = 48;
/** Wait after load before warming, so the game join / NUI boot is not slowed. */
const WARM_DELAY_MS = 4000;
const SAVE_DELAY_MS = 5000;

interface Known {
  spec: MapSpec;
  /** px per --u when it was drawn. */
  u: number;
  uses: number;
}

function load(): Known[] {
  try {
    const list = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]") as Known[];
    // Halved every session: maps of screens no longer opened sink out of the warm set
    return Array.isArray(list) ? list.map((item) => ({ ...item, uses: Math.ceil(item.uses / 2) })) : [];
  } catch {
    return [];
  }
}

const known = load();
let saveTimer = 0;

function save() {
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(known));
    } catch {
      // storage full or blocked: warming just starts cold next time
    }
  }, SAVE_DELAY_MS);
}

/** Counts one use of a map; called by the runtime whenever a glass picks its filter. */
export function rememberMap(spec: MapSpec) {
  const u = unitPx();
  if (!u) return;
  const key = mapKey(spec);
  const hit = known.find((item) => mapKey(item.spec) === key && Math.abs(item.u - u) < 0.001);
  if (hit) hit.uses++;
  else known.push({ spec, u, uses: 1 });
  known.sort((a, b) => b.uses - a.uses);
  known.length = Math.min(known.length, KEEP_COUNT);
  save();
}

/** Same shape at the current phone scale (the player may have resized the phone since). */
function rescale({ spec, u }: Known, now: number, step: number): MapSpec {
  if (Math.abs(u - now) < 0.001) return spec;
  const k = now / u;
  const side = (px: number) => Math.max(step, Math.round((px * k) / step) * step);
  return {
    ...spec,
    width: side(spec.width),
    height: side(spec.height),
    radii: spec.radii.map((r) => Math.round(r * k)) as MapSpec["radii"],
    mapBlur: Math.max(1, Math.round(spec.mapBlur * k)),
  };
}

/** Draws the warm set one map per idle slice; waits for the phone to mount first. */
export function startWarmup(step: number) {
  window.setTimeout(function begin() {
    const u = unitPx();
    if (!u) {
      window.setTimeout(begin, WARM_DELAY_MS);
      return;
    }
    const todo = known.slice(0, WARM_COUNT).map((item) => rescale(item, u, step));
    const next = () => {
      const spec = todo.shift();
      if (!spec) return;
      void prewarmMap(spec).then(() => requestIdleCallback(next, { timeout: 2000 }));
    };
    requestIdleCallback(next, { timeout: 2000 });
  }, WARM_DELAY_MS);
}
