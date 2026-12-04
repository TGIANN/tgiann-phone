import { useEffect } from "react";
import { useMap } from "@/components/ui/map/mapContext";
import { useStore } from "react-redux";
import type { RootState } from "@/app/store";
import { useAppSelector } from "@/app/hooks";
import { clampZoom } from "@/lib/maps/crs";
import { gameZoom, showPoint } from "@/lib/maps/view";
import { getMapsUi, setMapsUi } from "@/components/apps/maps/mapsUi";

/** Where a focused point lands: above the place card when one is open, else the centre. */
function anchorFor(state: RootState): number {
  if (!state.maps.selected) return 0.5;
  return getMapsUi().placeView === "details" ? 0.3 : 0.42;
}

/** Last request already shown: a reopened app does not replay an old focus. */
let handledSeq = 0;

/** Runs `focusMap` requests: one animated move per request (a new seq), which also ends follow mode. */
export default function FocusController() {
  const { map } = useMap();
  const store = useStore<RootState>();
  const seq = useAppSelector((s) => s.maps.focus?.seq ?? 0);

  useEffect(() => {
    const focus = store.getState().maps.focus;
    if (!map || !focus || seq <= handledSeq) return;
    handledSeq = seq;
    if (getMapsUi().following) setMapsUi({ following: false });
    const zoom = focus.zoom !== undefined ? clampZoom(focus.zoom) : gameZoom(map);
    showPoint(map, focus, zoom, anchorFor(store.getState()));
  }, [map, store, seq]);

  return null;
}
