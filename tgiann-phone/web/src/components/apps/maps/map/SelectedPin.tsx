import { useEffect } from "react";
import { useAppSelector } from "@/app/hooks";
import { useMap } from "@/components/ui/map/mapContext";
import { toLngLat } from "@/lib/maps/crs";
import { htmlMarker, selectedPinHtml } from "@/lib/maps/markerHtml";
import { selectionOnMarker } from "@/components/apps/maps/map/markerHit";

/** Blue pin on a selected bare point. A selected marker grows instead, and the route destination has its own marker. */
export default function SelectedPin() {
  const { map } = useMap();
  const x = useAppSelector((s) => s.maps.selected?.x);
  const y = useAppSelector((s) => s.maps.selected?.y);
  const isDestination = useAppSelector((s) => s.maps.route.active && s.maps.route.x === x && s.maps.route.y === y);
  const onMarker = useAppSelector(selectionOnMarker);

  useEffect(() => {
    if (!map || x === undefined || y === undefined || isDestination || onMarker) return;
    const marker = htmlMarker(selectedPinHtml(), { zIndex: 800 }).setLngLat(toLngLat({ x, y })).addTo(map);
    marker.getElement().style.pointerEvents = "none";
    return () => {
      marker.remove();
    };
  }, [map, x, y, isDestination, onMarker]);

  return null;
}
