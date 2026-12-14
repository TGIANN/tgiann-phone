import { memo } from "react";
import type { MapPlace, MapPoint } from "@/types/maps";
import { useLang } from "@/hooks/useLang";
import { formatDistance } from "@/lib/maps/format";
import { distanceBetween } from "@/components/apps/maps/find/findFormat";
import { usePointInfo } from "@/components/apps/maps/usePlaceText";
import PlaceBadge from "@/components/apps/maps/map/PlaceBadge";
import PlaceRow from "@/components/apps/maps/saved/PlaceRow";

interface PlaceListRowProps {
  place: MapPlace;
  categoryLabel: string;
  /** Distance origin (snapped, so rows do not re-render on every position tick). */
  from: MapPoint | null;
  onOpen: (place: MapPlace) => void;
}

/** A server place: blip badge, name, then category, distance and the street it is on (blip names repeat: "Garage", "Hospital"). */
function PlaceListRow({ place, categoryLabel, from, onOpen }: PlaceListRowProps) {
  const lang = useLang();
  const info = usePointInfo(place);
  const subtitle = [categoryLabel, from ? formatDistance(distanceBetween(from, place), lang) : null, info?.street ?? info?.zone].filter(Boolean).join(" · ");

  return <PlaceRow leading={<PlaceBadge icon={place.icon} category={place.category} color={place.color} size={40} />} title={place.name} subtitle={subtitle} onOpen={() => onOpen(place)} />;
}

export default memo(PlaceListRow);
