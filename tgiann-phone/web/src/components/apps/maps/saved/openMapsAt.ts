import type { AppDispatch } from "@/app/store";
import type { MapPoint } from "@/types/maps";
import { focusMap, setMapsTab, setSelected } from "@/store/mapsSlice";
import { openApp } from "@/store/phoneSlice";
import { setMapsUi } from "@/components/apps/maps/mapsUi";

/** Opens Maps on a point with its place card (chat location bubble, accepted TDrop). */
export function openMapsAt(dispatch: AppDispatch, point: MapPoint & { label?: string }) {
  dispatch(setSelected({ x: point.x, y: point.y, label: point.label }));
  dispatch(focusMap({ x: point.x, y: point.y, zoom: 5 }));
  dispatch(setMapsTab("explore"));
  setMapsUi({ placeView: "details", routeView: false });
  dispatch(openApp("maps"));
}
