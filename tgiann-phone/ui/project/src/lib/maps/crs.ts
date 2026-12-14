import type { MapPoint } from "@/types/maps";

/** Game area covered by the 16384 x 24576 px image at zoom 7 (1.8204 px per metre). */
export const GAME_MIN_X = -4140;
export const GAME_MAX_X = 4860;
export const GAME_MIN_Y = -5100;
export const GAME_MAX_Y = 8400;
const SPAN_X = GAME_MAX_X - GAME_MIN_X;
const SPAN_Y = GAME_MAX_Y - GAME_MIN_Y;

/* The tile pyramid is a plain XYZ set: at tile zoom 0 the image fills the top left 128 x 192 px of the 256 px tile,
   so in Web Mercator it covers x 0..0.5 and y 0..0.75. Game points are linear in mercator space, so markers, lines
   and tiles line up; only the lng/lat values MapLibre takes need the mercator formulas. */
const MERC_W = 0.5;
const MERC_H = 0.75;

/** Map zooms are counted like the tile zooms (7 = full image size). MapLibre's world is 512 px wide, one zoom less. */
export const MIN_ZOOM = 2;
export const MAX_ZOOM = 7;
export const DEFAULT_MAX_NATIVE_ZOOM = 5;
export const DEFAULT_ZOOM = 4;
export const toGlZoom = (zoom: number) => zoom - 1;
export const fromGlZoom = (zoom: number) => zoom + 1;

const lngOf = (mx: number) => mx * 360 - 180;
const latOf = (my: number) => (360 / Math.PI) * Math.atan(Math.exp(((180 - my * 360) * Math.PI) / 180)) - 90;
const mercX = (lng: number) => (lng + 180) / 360;
const mercY = (lat: number) => (180 - (180 / Math.PI) * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360))) / 360;

/** Game point → [lng, lat] for MapLibre. */
export const toLngLat = (point: MapPoint): [number, number] => [
  lngOf(((point.x - GAME_MIN_X) / SPAN_X) * MERC_W),
  latOf(((GAME_MAX_Y - point.y) / SPAN_Y) * MERC_H),
];

/** MapLibre lng/lat → game point. */
export const fromLngLat = (lngLat: { lng: number; lat: number }): MapPoint => ({
  x: GAME_MIN_X + (mercX(lngLat.lng) / MERC_W) * SPAN_X,
  y: GAME_MAX_Y - (mercY(lngLat.lat) / MERC_H) * SPAN_Y,
});

/** [west, south, east, north] of the game image, padded by `pad` of its size on every side. */
export function gameLngLatBounds(pad = 0): [number, number, number, number] {
  const [west, north] = toLngLat({ x: GAME_MIN_X - SPAN_X * pad, y: GAME_MAX_Y + SPAN_Y * pad });
  const [east, south] = toLngLat({ x: GAME_MAX_X + SPAN_X * pad, y: GAME_MIN_Y - SPAN_Y * pad });
  // The image starts at the world's west and north edge: padding can not reach past them. West stays a hair inside
  // -180: MapLibre wraps the bound into [-180, 180) and an exact -180 turns into +180 (the map then locks to the edge)
  return [Math.max(west, -179.9999), Math.max(south, -85), east, Math.min(north, 85.05)];
}

export const isFinitePoint = (point: unknown): point is MapPoint => {
  const p = point as MapPoint | null;
  return !!p && Number.isFinite(p.x) && Number.isFinite(p.y) && Math.abs(p.x) < 20000 && Math.abs(p.y) < 20000;
};

export const distance2d = (a: MapPoint, b: MapPoint) => Math.hypot(a.x - b.x, a.y - b.y);

export const clampZoom = (zoom: number, min = MIN_ZOOM, max = MAX_ZOOM) => Math.min(max, Math.max(min, Math.round(zoom)));

/** MapLibre options shared by the Maps map and the custom app GameMap (2D only: no rotate, no pitch). */
export function baseMapOptions(center: MapPoint, zoom: number) {
  return {
    center: toLngLat(center),
    zoom: toGlZoom(zoom),
    minZoom: toGlZoom(MIN_ZOOM),
    maxZoom: toGlZoom(MAX_ZOOM),
    maxBounds: gameLngLatBounds(0.05),
    maxPitch: 0,
    dragRotate: false,
    pitchWithRotate: false,
    touchPitch: false,
    keyboard: false,
    boxZoom: false,
    attributionControl: false as const,
    renderWorldCopies: false,
    fadeDuration: 0,
  };
}
