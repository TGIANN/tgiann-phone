import { memo, useCallback } from "react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setSelected } from "@/store/mapsSlice";
import type { MapMarker } from "@/types/maps";
import { emitMarkerClick } from "@/lib/maps/markerEvents";
import { setMapsUi } from "@/components/apps/maps/mapsUi";
import MarkerView from "@/components/apps/maps/map/MarkerView";
import { LayerBubble } from "@/components/apps/maps/map/MarkerBubble";
import { samePoint } from "@/components/apps/maps/map/markerHit";

const Z_BY_KIND: Record<MapMarker["kind"], number> = { place: 0, pin: 100, saved: 200, device: 300, person: 400 };

const LayerMarker = memo(function LayerMarker({ marker, layer, selected, onPick }: { marker: MapMarker; layer: string; selected: boolean; onPick: (marker: MapMarker, layer: string) => void }) {
  return (
    <MarkerView x={marker.x} y={marker.y} zIndex={Z_BY_KIND[marker.kind] ?? 0} selected={selected} onClick={() => onPick(marker, layer)}>
      <LayerBubble marker={marker} />
    </MarkerView>
  );
});

/** Marker layers filled by other tabs (saved, people, devices...). Markers with an `onClickAction` go to their owner. */
export default function LayerMarkers() {
  const dispatch = useAppDispatch();
  const layers = useAppSelector((s) => s.maps.markers);
  const selected = useAppSelector((s) => s.maps.selected);
  const tab = useAppSelector((s) => s.maps.tab);

  const pick = useCallback(
    (marker: MapMarker, layer: string) => {
      if (marker.onClickAction) {
        emitMarkerClick(marker, layer);
        return;
      }
      setMapsUi({ placeView: tab === "explore" ? "preview" : "details" });
      dispatch(setSelected({ x: marker.x, y: marker.y, label: marker.label }));
    },
    [dispatch, tab]
  );

  return Object.entries(layers).flatMap(([layer, markers]) =>
    markers.map((marker) => <LayerMarker key={`${layer}:${marker.id}`} marker={marker} layer={layer} selected={!!selected && samePoint(marker, selected)} onPick={pick} />)
  );
}
