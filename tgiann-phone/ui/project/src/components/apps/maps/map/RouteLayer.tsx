import { useEffect } from "react";
import { useStore } from "react-redux";
import type { GeoJSONSource, GeoJSONSourceSpecification } from "maplibre-gl";
import type { RootState } from "@/app/store";
import type { MapPosition } from "@/types/maps";
import { useAppSelector } from "@/app/hooks";
import { useMap } from "@/components/ui/map/mapContext";
import { toLngLat } from "@/lib/maps/crs";
import { destinationMarkerHtml, htmlMarker, MAP_ACCENT } from "@/lib/maps/markerHtml";
import { uPx } from "@/lib/phoneUnits";

const LINE_U = 5;
const SOURCE = "maps-route";

const lineData = (coordinates: [number, number][]): GeoJSONSourceSpecification["data"] => ({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates } });

/** Active GPS route: destination marker and the road line of the game's GPS (straight from the player when the game has
 *  no route), redrawn from store updates without a React render. */
export default function RouteLayer({ dark }: { dark: boolean }) {
  const { map } = useMap();
  const store = useStore<RootState>();
  const active = useAppSelector((s) => s.maps.route.active);
  const x = useAppSelector((s) => s.maps.route.x);
  const y = useAppSelector((s) => s.maps.route.y);

  useEffect(() => {
    if (!map || !active || x === undefined || y === undefined) return;
    const destination = toLngLat({ x, y });
    const marker = htmlMarker(destinationMarkerHtml(dark), { zIndex: 900 }).setLngLat(destination).addTo(map);
    marker.getElement().style.pointerEvents = "none";
    let from = destination;
    let last: MapPosition | null = null;
    let lastPath: [number, number][] | undefined;
    let road: [number, number][] = [];
    const coordinates = () => [from, ...road, destination];

    // The layer lives in the style: added once it is parsed and again after any style reload
    const addLayer = () => {
      if (!map.getLayer("game-sea") || map.getSource(SOURCE)) return;
      map.addSource(SOURCE, { type: "geojson", data: lineData(coordinates()) });
      map.addLayer({
        id: SOURCE,
        type: "line",
        source: SOURCE,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": MAP_ACCENT, "line-width": Math.max(3, LINE_U * uPx()), "line-opacity": 0.9 },
      });
    };
    const sync = () => {
      const { position, route } = store.getState().maps;
      if ((!position || position === last) && route.path === lastPath) return;
      if (position) {
        last = position;
        from = toLngLat(position);
      }
      if (route.path !== lastPath) {
        lastPath = route.path;
        // The first sample is where the player stands: the live position replaces it
        road = (route.path ?? []).slice(1).map(([px, py]) => toLngLat({ x: px, y: py }));
      }
      (map.getSource(SOURCE) as GeoJSONSource | undefined)?.setData(lineData(coordinates()));
    };
    addLayer();
    sync();
    map.on("style.load", addLayer);
    const unsubscribe = store.subscribe(sync);
    return () => {
      unsubscribe();
      map.off("style.load", addLayer);
      marker.remove();
      if (map.getLayer(SOURCE)) map.removeLayer(SOURCE);
      if (map.getSource(SOURCE)) map.removeSource(SOURCE);
    };
  }, [map, store, active, x, y, dark]);

  return null;
}
