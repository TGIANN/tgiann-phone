import { useEffect } from "react";
import { useMap } from "@/components/ui/map/mapContext";
import { applyGameStyle } from "@/lib/maps/tiles";
import type { MapStyle } from "@/types/maps";

/** Shows the day or night tile set. Applied on every style load too, before the first tiles are requested. */
export default function StyleTiles({ style }: { style: MapStyle }) {
  const { map } = useMap();

  useEffect(() => {
    if (!map) return;
    const apply = () => applyGameStyle(map, style);
    // isStyleLoaded() stays false while tiles load; applyGameStyle itself skips a style that is not parsed yet
    apply();
    map.on("style.load", apply);
    return () => {
      map.off("style.load", apply);
    };
  }, [map, style]);

  return null;
}
