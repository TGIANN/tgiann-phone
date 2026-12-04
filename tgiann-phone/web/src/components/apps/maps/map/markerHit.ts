import type { RootState } from "@/app/store";
import type { MapPoint } from "@/types/maps";
import { placeCategory } from "@/lib/maps/placeIcons";

export const samePoint = (a: MapPoint, b: MapPoint) => a.x === b.x && a.y === b.y;

/** The selection sits on a drawn marker (a shown place, a layer marker or the player): that marker is highlighted and no pin is dropped on it. */
export function selectionOnMarker(s: RootState): boolean {
  const sel = s.maps.selected;
  if (!sel) return false;
  if ("marker" in sel && sel.marker) return true;
  const off = new Set(s.settings.mapsHiddenCategories);
  const shown = s.maps.places.some((p) => samePoint(p, sel) && (p.source === "pin" || (s.settings.mapsShowPlaces && !off.has(placeCategory(p.category)))));
  return shown || Object.values(s.maps.markers).some((layer) => layer.some((m) => samePoint(m, sel)));
}
