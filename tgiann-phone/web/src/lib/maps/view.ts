import type { Map as GlMap } from "maplibre-gl";
import type { MapPoint } from "@/types/maps";
import { fromGlZoom, toGlZoom, toLngLat } from "@/lib/maps/crs";

/** Current zoom in map (tile) zoom numbers. */
export const gameZoom = (map: GlMap) => fromGlZoom(map.getZoom());

/** Screen offset that puts the target at `anchorY` (0 = top, 1 = bottom) instead of the centre. */
const anchorOffset = (map: GlMap, anchorY: number): [number, number] => [0, map.getContainer().clientHeight * (anchorY - 0.5)];

/** Moves to a point: an eased pan when the zoom stays, a pan and zoom otherwise. */
export function showPoint(map: GlMap, point: MapPoint, zoom: number, anchorY = 0.5) {
  map.easeTo({ center: toLngLat(point), zoom: toGlZoom(zoom), offset: anchorOffset(map, anchorY), duration: 500 });
}

/** Follow-mode step: short pan to keep the player at `anchorY`, skipped for sub-pixel moves. */
export function followPoint(map: GlMap, point: MapPoint, anchorY = 0.5) {
  const at = map.project(toLngLat(point));
  const want = { x: map.getContainer().clientWidth / 2, y: map.getContainer().clientHeight * anchorY };
  if (Math.abs(at.x - want.x) < 1 && Math.abs(at.y - want.y) < 1) return;
  map.easeTo({ center: toLngLat(point), offset: anchorOffset(map, anchorY), duration: 450, easing: (t) => t });
}
