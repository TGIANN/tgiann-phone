import { createContext, useContext } from "react";
import type { Map as GlMap, Marker } from "maplibre-gl";

export type MapTheme = "light" | "dark";

export type MapContextValue = {
  map: GlMap | null;
  /** Map and its current style are loaded (sources and layers can be added). */
  isLoaded: boolean;
  resolvedTheme: MapTheme;
};

export const MapContext = createContext<MapContextValue | null>(null);

/** mapcn useMap: the MapLibre instance of the nearest <Map> and its load state. */
export function useMap() {
  const context = useContext(MapContext);
  if (!context) throw new Error("useMap must be used within a Map component");
  return context;
}

export type MarkerContextValue = {
  marker: Marker;
  map: GlMap | null;
};

export const MarkerContext = createContext<MarkerContextValue | null>(null);

export function useMarkerContext() {
  const context = useContext(MarkerContext);
  if (!context) throw new Error("Marker components must be used within MapMarker");
  return context;
}
