import { memo, useCallback, useMemo } from "react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setSelected } from "@/store/mapsSlice";
import type { MapPlace } from "@/types/maps";
import { placeCategory } from "@/lib/maps/placeIcons";
import { setMapsUi } from "@/components/apps/maps/mapsUi";
import MarkerView from "@/components/apps/maps/map/MarkerView";
import { GlyphBubble } from "@/components/apps/maps/map/MarkerBubble";
import { samePoint } from "@/components/apps/maps/map/markerHit";

const PlaceMarker = memo(function PlaceMarker({ place, selected, onPick }: { place: MapPlace; selected: boolean; onPick: (place: MapPlace) => void }) {
  return (
    <MarkerView x={place.x} y={place.y} place={place.source !== "pin"} selected={selected} onClick={() => onPick(place)}>
      <GlyphBubble icon={place.icon} category={place.category} color={place.color} size={place.source === "pin" ? 30 : 26} title={place.name} />
    </MarkerView>
  );
});

/** Server places and script pins; a tap opens the small place card (the full card in other tabs). The Maps settings hide places (all, or by category); script pins always show. */
export default function PlaceMarkers() {
  const dispatch = useAppDispatch();
  const places = useAppSelector((s) => s.maps.places);
  const selected = useAppSelector((s) => s.maps.selected);
  const tab = useAppSelector((s) => s.maps.tab);
  const showPlaces = useAppSelector((s) => s.settings.mapsShowPlaces);
  const hidden = useAppSelector((s) => s.settings.mapsHiddenCategories);

  const shown = useMemo(() => {
    const off = new Set(hidden);
    return places.filter((place) => place.source === "pin" || (showPlaces && !off.has(placeCategory(place.category))));
  }, [places, showPlaces, hidden]);

  const pick = useCallback(
    (place: MapPlace) => {
      setMapsUi({ placeView: tab === "explore" ? "preview" : "details" });
      dispatch(setSelected(place));
    },
    [dispatch, tab]
  );

  return shown.map((place) => <PlaceMarker key={place.id} place={place} selected={!!selected && samePoint(place, selected)} onPick={pick} />);
}
