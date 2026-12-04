import type { ReactNode } from "react";
import { MapMarker, MarkerContent } from "@/components/ui/map/map-marker";
import { toLngLat } from "@/lib/maps/crs";

interface MarkerViewProps {
  x: number;
  y: number;
  /** A config place: hidden at the lowest zoom (density rule in mapCss). */
  place?: boolean;
  zIndex?: number;
  /** The open card's marker: drawn larger and on top. */
  selected?: boolean;
  onClick?: () => void;
  children: ReactNode;
}

const SELECTED_SCALE = 1.35;
const SELECTED_Z = 2000;

/** A game point marker whose body is React (mapcn MapMarker). The zero-size body box sits on the point, so scaling it
 *  from its top left corner grows the marker around the point. */
export default function MarkerView({ x, y, place = false, zIndex = 0, selected = false, onClick, children }: MarkerViewProps) {
  const [longitude, latitude] = toLngLat({ x, y });
  return (
    <MapMarker longitude={longitude} latitude={latitude} zIndex={selected ? SELECTED_Z : zIndex} kind={place && !selected ? "place" : undefined} onClick={onClick}>
      <MarkerContent>
        <div
          className="origin-top-left transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
          style={{ transform: `scale(${selected ? SELECTED_SCALE : 1})`, filter: selected ? "drop-shadow(0 calc(var(--u) * 6) calc(var(--u) * 8) rgba(0,0,0,0.35))" : undefined }}
        >
          {children}
        </div>
      </MarkerContent>
    </MapMarker>
  );
}
