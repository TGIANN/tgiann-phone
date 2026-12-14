import type { AppDispatch } from "@/app/store";
import type { MapPoint } from "@/types/maps";
import { focusMap } from "@/store/mapsSlice";
import { mapsMap } from "@/components/apps/maps/mapsUi";

/** Map px per game metre at map zoom 0 (lib/maps/crs: 16384 px over 9000 m at zoom 7). */
const PX_PER_M_Z0 = 16384 / (9000 * 128);
/** Share of the map height the target moves up so it clears the Find panel. */
const LIFT = 0.24;

/** Centres the map a bit south of a point so the point sits in the free strip above the panel. */
export function focusAbovePanel(dispatch: AppDispatch, point: MapPoint, zoom = 5) {
  const height = mapsMap.current?.getContainer().clientHeight ?? 0;
  const lift = height > 0 ? (height * LIFT) / (2 ** zoom * PX_PER_M_Z0) : 0;
  dispatch(focusMap({ x: point.x, y: point.y - lift, zoom }));
}
