import { useEffect } from "react";
import { useStore } from "react-redux";
import type { RootState } from "@/app/store";
import type { MapPosition } from "@/types/maps";
import { useMap } from "@/components/ui/map/mapContext";
import { setSelected } from "@/store/mapsSlice";
import { toLngLat } from "@/lib/maps/crs";
import { htmlMarker, selfMarkerHtml } from "@/lib/maps/markerHtml";
import { followPoint } from "@/lib/maps/view";
import { followAnchor, getMapsUi, setMapsUi, subscribeMapsUi } from "@/components/apps/maps/mapsUi";

/** Player marker: moved with setLngLat and its arrow rotated straight from store updates, no React render per position. */
export default function SelfMarker({ dark }: { dark: boolean }) {
  const { map } = useMap();
  const store = useStore<RootState>();

  useEffect(() => {
    if (!map) return;
    // The body box grows from the point while the player's own card is open
    const marker = htmlMarker(`<div class="maps-self-body" style="transform-origin:0 0;transition:transform 200ms cubic-bezier(0.34,1.56,0.64,1)">${selfMarkerHtml(dark)}</div>`, { zIndex: 1000 });
    const arrow = marker.getElement().querySelector<HTMLElement>(".maps-self-arrow");
    const body = marker.getElement().querySelector<HTMLElement>(".maps-self-body");
    let picked = false;
    let last: MapPosition | null = null;
    let heading = NaN;
    let following = getMapsUi().following;

    const sync = () => {
      const selected = store.getState().maps.selected;
      const nowPicked = !!selected && "marker" in selected && selected.marker === true;
      if (nowPicked !== picked && body) {
        picked = nowPicked;
        body.style.transform = picked ? "scale(1.3)" : "";
      }
      const position = store.getState().maps.position;
      const nowFollowing = getMapsUi().following;
      const followStarted = nowFollowing && !following;
      following = nowFollowing;
      if (!position || (position === last && !followStarted)) return;
      marker.setLngLat(toLngLat(position));
      if (!last) marker.addTo(map);
      last = position;
      const rounded = Math.round(position.heading ?? 0);
      if (rounded !== heading) {
        heading = rounded;
        if (arrow) arrow.style.transform = `rotate(${rounded}deg)`;
      }
      if (following) followPoint(map, position, followAnchor());
    };

    const onClick = (e: MouseEvent) => {
      e.stopPropagation();
      const position = store.getState().maps.position;
      if (!position) return;
      const dict = store.getState().lang.dict;
      setMapsUi({ placeView: "details" });
      store.dispatch(setSelected({ x: position.x, y: position.y, label: dict.UI_MAPS_MY_LOCATION ?? "My Location", marker: true }));
    };
    marker.getElement().addEventListener("click", onClick);

    sync();
    const unsubscribe = store.subscribe(sync);
    const unsubscribeUi = subscribeMapsUi(sync);
    return () => {
      unsubscribe();
      unsubscribeUi();
      marker.getElement().removeEventListener("click", onClick);
      marker.remove();
    };
  }, [map, store, dark]);

  return null;
}
