import { isEnvBrowser } from "fivem-nui-react";
import store from "@/app/store";
import { setPins, setPosition, setRoute } from "@/store/mapsSlice";
import { addNotification } from "@/store/notifSlice";
import { mapsClient } from "@/lib/maps/mapsClient";
import { MOCK_MAPS } from "@/dev/mockMaps";
import type { MapPlace, MapPosition, RouteInfo } from "@/types/maps";

let holders = 0;
let stopStream: (() => void) | null = null;

function onRoute(route: RouteInfo) {
  store.dispatch(setRoute(route));
  if (!route.active && route.arrived) {
    const dict = store.getState().lang.dict;
    store.dispatch(addNotification({ app: "maps", title: "Maps", message: dict.UI_MAPS_ARRIVED ?? "You have arrived" }));
  }
}

function onMessage(event: MessageEvent) {
  const msg = event.data as { action?: string; data?: unknown } | null;
  if (!msg || typeof msg.action !== "string") return;
  if (msg.action === "mapsPosition") store.dispatch(setPosition(msg.data as MapPosition));
  else if (msg.action === "mapsRoute") onRoute(msg.data as RouteInfo);
  else if (msg.action === "mapsPins") store.dispatch(setPins(((msg.data as { pins?: MapPlace[] } | null)?.pins ?? []) as MapPlace[]));
}

function start() {
  mapsClient.track(true);
  if (isEnvBrowser() && MOCK_MAPS) {
    stopStream = MOCK_MAPS.stream({ onPosition: (position) => store.dispatch(setPosition(position)), onRoute });
    return;
  }
  window.addEventListener("message", onMessage);
  stopStream = () => window.removeEventListener("message", onMessage);
}

function stop() {
  stopStream?.();
  stopStream = null;
  mapsClient.track(false);
}

/** Position / route / pins stream shared by Maps and custom app GameMaps: on while at least one holder needs it. Returns the release. */
export function acquireMapsTracking(): () => void {
  holders += 1;
  if (holders === 1) start();
  let released = false;
  return () => {
    if (released) return;
    released = true;
    holders -= 1;
    if (holders === 0) stop();
  };
}
