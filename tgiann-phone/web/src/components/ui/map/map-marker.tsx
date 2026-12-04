import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Marker, type MarkerOptions } from "maplibre-gl";
import { cn } from "@/lib/utils";
import { MarkerContext, useMap, useMarkerContext } from "@/components/ui/map/mapContext";

/* mapcn MapMarker + MarkerContent: a MapLibre marker whose body is React (portaled into the marker element).
   Phone additions: `zIndex` (stacking between marker kinds), `kind` (data-kind on the element for CSS rules) and a
   click that does not reach the map underneath. */

type MapMarkerProps = {
  longitude: number;
  latitude: number;
  children: ReactNode;
  onClick?: (e: MouseEvent) => void;
  /** Stacking order between markers (higher on top). */
  zIndex?: number;
  /** Written to the marker element as data-kind. */
  kind?: string;
} & Omit<MarkerOptions, "element" | "className">;

function MapMarker({ longitude, latitude, children, onClick, zIndex = 0, kind, ...markerOptions }: MapMarkerProps) {
  const { map } = useMap();
  const [marker] = useState(() => new Marker({ anchor: "center", ...markerOptions, element: document.createElement("div") }).setLngLat([longitude, latitude]));

  useEffect(() => {
    if (!onClick) return;
    const element = marker.getElement();
    const handle = (e: MouseEvent) => {
      e.stopPropagation();
      onClick(e);
    };
    element.addEventListener("click", handle);
    return () => element.removeEventListener("click", handle);
  }, [marker, onClick]);

  useEffect(() => {
    if (!map) return;
    marker.addTo(map);
    return () => {
      marker.remove();
    };
  }, [map, marker]);

  useEffect(() => {
    const current = marker.getLngLat();
    if (current.lng !== longitude || current.lat !== latitude) marker.setLngLat([longitude, latitude]);
  }, [marker, longitude, latitude]);

  useEffect(() => {
    const element = marker.getElement();
    element.style.zIndex = zIndex ? String(zIndex) : "";
    if (kind) element.dataset.kind = kind;
    else delete element.dataset.kind;
  }, [marker, zIndex, kind]);

  return <MarkerContext.Provider value={{ marker, map }}>{children}</MarkerContext.Provider>;
}

function MarkerContent({ children, className }: { children: ReactNode; className?: string }) {
  const { marker } = useMarkerContext();
  return createPortal(<div className={cn("relative cursor-pointer", className)}>{children}</div>, marker.getElement());
}

export { MapMarker, MarkerContent };
