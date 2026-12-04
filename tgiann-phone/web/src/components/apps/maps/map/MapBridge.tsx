import { useEffect, useRef } from "react";
import { useStore } from "react-redux";
import type { MapMouseEvent } from "maplibre-gl";
import type { RootState } from "@/app/store";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useMap } from "@/components/ui/map/mapContext";
import { focusMap, setSelected } from "@/store/mapsSlice";
import { fromLngLat, toLngLat } from "@/lib/maps/crs";
import { gameZoom } from "@/lib/maps/view";
import { emitMapTap } from "@/lib/maps/markerEvents";
import { getMapsUi, mapsMap, setMapsUi } from "@/components/apps/maps/mapsUi";
import { usePinHintSeen } from "@/components/apps/maps/pinHint";

/** Share of the map height (from the top) a dropped pin stays visible above the place card without moving the map. */
const CARD_FREE = 0.45;

/**
 * Map wiring: shared instance ref, zoom attribute for marker density, a drag ends follow mode.
 * One rule for the mouse: a click (left or right) on the map drops a pin there and opens its card; markers open their
 * own card. On the Find tab a click only closes the open person / device card.
 */
export default function MapBridge() {
  const { map } = useMap();
  const dispatch = useAppDispatch();
  const store = useStore<RootState>();
  const hasPosition = useAppSelector((s) => s.maps.position !== null);
  const [, setHintSeen] = usePinHintSeen();
  const centered = useRef(false);

  useEffect(() => {
    if (!map) return;
    mapsMap.current = map;
    const container = map.getContainer();
    container.classList.add("maps-map");
    const setZoomAttr = () => {
      container.dataset.zoom = String(Math.round(gameZoom(map)));
    };
    setZoomAttr();

    const drop = (e: MapMouseEvent) => {
      emitMapTap();
      if (store.getState().maps.tab === "find") return;
      const point = fromLngLat(e.lngLat);
      dispatch(setSelected(point));
      setMapsUi({ placeView: "details", following: false });
      setHintSeen(true);
      // Only a pin the place card would cover moves the map
      if (e.point.y > container.clientHeight * CARD_FREE) dispatch(focusMap(point));
    };
    const onDragStart = () => {
      if (getMapsUi().following) setMapsUi({ following: false });
    };
    map.on("zoomend", setZoomAttr);
    map.on("click", drop);
    map.on("contextmenu", drop);
    map.on("dragstart", onDragStart);
    return () => {
      map.off("zoomend", setZoomAttr);
      map.off("click", drop);
      map.off("contextmenu", drop);
      map.off("dragstart", onDragStart);
      if (mapsMap.current === map) mapsMap.current = null;
    };
  }, [map, dispatch, store, setHintSeen]);

  useEffect(() => {
    if (!map || !hasPosition || centered.current) return;
    centered.current = true;
    const position = store.getState().maps.position;
    if (position) map.jumpTo({ center: toLngLat(position) });
  }, [hasPosition, map, store]);

  return null;
}
