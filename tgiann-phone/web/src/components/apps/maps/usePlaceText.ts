import { useEffect, useState } from "react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import type { MapPoint, MapPointInfo, MapSelection } from "@/types/maps";
import { pointInfo } from "@/lib/maps/mapsClient";
import { nearestPostal } from "@/lib/maps/search";
import { categoryLangKey } from "@/lib/maps/placeIcons";

/** Street / zone / postal of a point from the client (cached); the postal falls back to the local table. */
export function usePointInfo(point: MapPoint | null): MapPointInfo | null {
  const x = point?.x;
  const y = point?.y;
  const postals = useAppSelector((s) => s.maps.postals);
  const [info, setInfo] = useState<{ key: string; value: MapPointInfo | null } | null>(null);
  const key = x === undefined || y === undefined ? "" : `${x}:${y}`;

  useEffect(() => {
    if (x === undefined || y === undefined) return;
    let alive = true;
    pointInfo({ x, y }).then((value) => {
      if (alive) setInfo({ key: `${x}:${y}`, value });
    });
    return () => {
      alive = false;
    };
  }, [x, y]);

  if (!key) return null;
  const value = info?.key === key ? info.value : null;
  const postal = value?.postal ?? (x !== undefined && y !== undefined ? nearestPostal(postals, { x, y }) : undefined);
  return { ...value, postal };
}

export interface PlaceText {
  title: string;
  subtitle: string;
  description?: string;
  /** Name used when the point is saved or shared. */
  label: string;
}

const isPlace = (selection: MapSelection): selection is Extract<MapSelection, { id: string }> => "id" in selection && "name" in selection;

/** Card text of a selection: its name (or street, or "Dropped Pin"), then zone and postal. */
export function usePlaceText(selection: MapSelection | null): PlaceText {
  const lang = useLang();
  const info = usePointInfo(selection);
  const place = selection && isPlace(selection) ? selection : null;
  const label = place?.name ?? (selection && "label" in selection ? selection.label : undefined);
  const title = label || info?.street || lang("UI_MAPS_DROPPED_PIN");
  const parts = [place?.category ? lang(categoryLangKey(place.category)) : undefined, label ? info?.street : undefined, info?.zone, info?.postal ? lang("UI_MAPS_POSTAL", info.postal) : undefined].filter(
    (part): part is string => !!part && part !== title
  );
  return { title, subtitle: parts.join(" · "), description: place?.description, label: title };
}
