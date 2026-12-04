import { addProtocol, type Map as GlMap, type StyleSpecification } from "maplibre-gl";
import "@/lib/maps/maplibreWorker";
import type { MapStyle } from "@/types/maps";
import { DEFAULT_MAX_NATIVE_ZOOM, gameLngLatBounds } from "@/lib/maps/crs";
import { SEA_TILES } from "@/lib/maps/seaTiles";
import { BUILTIN_TILE_TEMPLATE } from "@/lib/maps/tileSource";

export const MAP_STYLES: MapStyle[] = ["day", "night"];

/** Sea colour of each tile set: shown behind the tiles and wherever a pure-sea tile was not shipped. */
export const SEA_COLORS: Record<MapStyle, string> = { day: "#3F8FD8", night: "#0B1830" };

const PROTOCOL = "gamemap";
/** 1x1 transparent PNG: what a sea tile or a missing tile draws as. */
const EMPTY_TILE = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="), (c) => c.charCodeAt(0)).buffer;

/* Tiles go through gamemap://<sea set>/<z>/<x>/<y>|<real url>: known sea tiles of the built-in set are never
   requested and a tile that fails to load turns transparent (the sea colour shows) instead of logging errors. */
addProtocol(PROTOCOL, async (params, abort) => {
  const match = /^gamemap:\/\/(\w+)\/(\d+)\/(\d+)\/(\d+)\|(.+)$/.exec(params.url);
  if (!match) return { data: EMPTY_TILE.slice(0) };
  const [, sea, z, x, y, url] = match;
  if (SEA_TILES[sea as MapStyle]?.has(`${z}/${x}/${y}`)) return { data: EMPTY_TILE.slice(0) };
  const res = await fetch(url, { signal: abort.signal }).catch(() => null);
  if (!res?.ok) return { data: EMPTY_TILE.slice(0) };
  return { data: await res.arrayBuffer() };
});

/** Absolute tile url template for a style: relative templates resolve against the phone page (iframes adopt the tiles). */
export function tileTemplate(style: MapStyle, custom: string | null | undefined): string {
  const template = (custom || BUILTIN_TILE_TEMPLATE).replace("{style}", style);
  if (/^[a-z][a-z0-9+.-]*:/i.test(template)) return template;
  const base = new URL(".", document.baseURI).href;
  if (template.startsWith("/")) return new URL(document.baseURI).origin + template;
  return base + template.replace(/^\.\//, "");
}

export interface GameTileOptions {
  tileUrl?: string | null;
  maxNativeZoom?: number;
}

const layerId = (style: MapStyle) => `game-tiles-${style}`;

/** One style with both tile sets: switching day/night only flips layer visibility (no style reload, no flash). */
export function gameMapStyle(style: MapStyle, { tileUrl, maxNativeZoom }: GameTileOptions = {}): StyleSpecification {
  const bounds = gameLngLatBounds();
  const sources: StyleSpecification["sources"] = {};
  for (const set of MAP_STYLES) {
    sources[set] = {
      type: "raster",
      tiles: [`${PROTOCOL}://${tileUrl ? "custom" : set}/{z}/{x}/{y}|${tileTemplate(set, tileUrl)}`],
      tileSize: 256,
      minzoom: 0,
      maxzoom: maxNativeZoom ?? DEFAULT_MAX_NATIVE_ZOOM,
      bounds,
    };
  }
  return {
    version: 8,
    sources,
    layers: [
      { id: "game-sea", type: "background", paint: { "background-color": SEA_COLORS[style] } },
      ...MAP_STYLES.map((set) => ({
        id: layerId(set),
        type: "raster" as const,
        source: set,
        layout: { visibility: set === style ? ("visible" as const) : ("none" as const) },
        paint: { "raster-fade-duration": 120, "raster-resampling": "linear" as const },
      })),
    ],
  };
}

/** Shows one tile set on a map built from gameMapStyle. */
export function applyGameStyle(map: GlMap, style: MapStyle) {
  if (!map.getLayer("game-sea")) return;
  map.setPaintProperty("game-sea", "background-color", SEA_COLORS[style]);
  for (const set of MAP_STYLES) map.setLayoutProperty(layerId(set), "visibility", set === style ? "visible" : "none");
}
