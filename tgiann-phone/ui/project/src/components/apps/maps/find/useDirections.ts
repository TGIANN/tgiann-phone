import type { MapPoint } from "@/types/maps";
import { startRoute } from "@/components/apps/maps/routeActions";

/** Directions to a point: the in-game GPS waypoint and Maps's route screen, labelled with who / what it leads to. */
export function useDirections() {
  return (point: MapPoint, label: string) => void startRoute({ x: point.x, y: point.y }, label);
}
