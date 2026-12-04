import store from "@/app/store";
import { setRoute, setSelected } from "@/store/mapsSlice";
import { addNotification } from "@/store/notifSlice";
import type { MapPoint } from "@/types/maps";
import { mapsClient } from "@/lib/maps/mapsClient";
import { setMapsUi } from "@/components/apps/maps/mapsUi";

function toast(key: string) {
  const dict = store.getState().lang.dict;
  store.dispatch(addNotification({ app: "maps", title: "Maps", message: dict[key] ?? key }));
}

/** Sets the in-game GPS waypoint and opens the route screen following the player. */
export async function startRoute(point: MapPoint, label: string) {
  const res = await mapsClient.setWaypoint(point);
  if (!res?.ok) {
    toast("UI_MAPS_ROUTE_FAILED");
    return;
  }
  const route = store.getState().maps.route;
  if (!route.active || route.x !== point.x || route.y !== point.y) store.dispatch(setRoute({ active: true, x: point.x, y: point.y }));
  store.dispatch(setSelected(null));
  setMapsUi({ routeView: true, routeLabel: label, following: true, placeView: "details" });
}

/** Removes the waypoint and closes the route screen. */
export function endRoute() {
  void mapsClient.clearWaypoint();
  store.dispatch(setRoute({ active: false }));
  setMapsUi({ routeView: false, following: false });
}

export { toast as mapsToast };
