import { useEffect, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import store from "@/app/store";
import { setMapsBoot, setPlaces } from "@/store/mapsSlice";
import { useLaunchHold } from "@/components/launchHold";
import { mapsClient } from "@/lib/maps/mapsClient";
import { acquireMapsTracking } from "@/lib/maps/tracking";
import { getMapsUi, setMapsUi } from "@/components/apps/maps/mapsUi";

/** A places scan walks every game blip on the client: at most one per 10 s. */
const PLACES_THROTTLE_MS = 10000;
let lastPlacesScan = 0;

/** Asks the client for the current places (game blips move and change); a failed call keeps the list. */
export function refreshPlaces() {
  const now = Date.now();
  if (now - lastPlacesScan < PLACES_THROTTLE_MS) return;
  lastPlacesScan = now;
  void mapsClient.places().then((places) => {
    if (places) store.dispatch(setPlaces(places));
  });
}

/** Boots Maps on open (places, postals, player, waypoint), streams the position while it is open and holds the splash until the first data. */
export function useMapsBoot(preview: boolean) {
  const dispatch = useAppDispatch();
  const [loaded, setLoaded] = useState(false);
  const routeActive = useAppSelector((s) => s.maps.route.active);

  useEffect(() => {
    if (preview) return;
    let alive = true;
    const release = acquireMapsTracking();
    mapsClient
      .boot()
      .then((res) => {
        if (alive && res) dispatch(setMapsBoot(res));
        if (alive) refreshPlaces();
      })
      .catch(() => undefined)
      .finally(() => {
        if (alive) setLoaded(true);
      });
    return () => {
      alive = false;
      release();
      setMapsUi({ following: false });
    };
  }, [preview, dispatch]);

  // The waypoint went away (arrived, removed on the pause map): the route screen closes
  useEffect(() => {
    if (!routeActive && getMapsUi().routeView) setMapsUi({ routeView: false, following: false });
  }, [routeActive]);

  useLaunchHold(!preview && !loaded);
}

