import { fetchNui } from "@/lib/nui";
import type { MapPlace, MapPoint, MapPointInfo, MapsBootResult } from "@/types/maps";
import { MOCK_MAPS } from "@/dev/mockMaps";

type Ok = { ok?: boolean };

/** Client-side (C) Maps callbacks: boot data, the position stream switch, the GPS waypoint and point info. */
export const mapsClient = {
  boot: () => fetchNui<MapsBootResult | null>("mapsBoot", {}, { mockData: MOCK_MAPS?.boot(), mockDelay: 120 }),
  places: () =>
    fetchNui<{ places?: MapPlace[] } | null>("mapsPlaces", {}, { mockData: MOCK_MAPS?.places(), mockDelay: 120 })
      .then((res) => (Array.isArray(res?.places) ? res.places : null))
      .catch(() => null),
  track: (on: boolean) => fetchNui<Ok>("mapsTrack", { on }, { mockData: { ok: true }, mockDelay: 0 }).catch(() => null),
  setWaypoint: (point: MapPoint) => fetchNui<Ok>("mapsSetWaypoint", { x: point.x, y: point.y }, { mockData: MOCK_MAPS?.setWaypoint(point), mockDelay: 80 }).catch(() => null),
  clearWaypoint: () => fetchNui<Ok>("mapsClearWaypoint", {}, { mockData: MOCK_MAPS?.clearWaypoint(), mockDelay: 80 }).catch(() => null),
  infoAt: (point: MapPoint) => fetchNui<MapPointInfo | null>("mapsInfoAt", { x: point.x, y: point.y }, { mockData: MOCK_MAPS?.infoAt(point), mockDelay: 60 }).catch(() => null),
};

const infoCache = new Map<string, Promise<MapPointInfo | null>>();
const INFO_CACHE_MAX = 400;

/** Street / zone / postal of a point, cached per 5 m cell. */
export function pointInfo(point: MapPoint): Promise<MapPointInfo | null> {
  const key = `${Math.round(point.x / 5)}:${Math.round(point.y / 5)}`;
  let hit = infoCache.get(key);
  if (!hit) {
    if (infoCache.size >= INFO_CACHE_MAX) infoCache.clear();
    hit = mapsClient.infoAt(point);
    infoCache.set(key, hit);
  }
  return hit;
}
