import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { formatDistance } from "@/lib/maps/format";
import type { PersonEntry } from "@/components/apps/maps/find/useFindPeople";
import { distanceBetween, nearestPostal } from "@/components/apps/maps/find/findFormat";

/** Where a person is, in one muted line: "Postal 8012 · 1.2 km", or why there is no position. */
export function usePersonPlace(entry: PersonEntry): string {
  const lang = useLang();
  const me = useAppSelector((s) => s.maps.position);
  const postals = useAppSelector((s) => s.maps.postals);
  const loc = entry.location;
  if (!entry.theirs) return lang("UI_MAPS_CAN_SEE_YOU");
  if (!loc) return lang("UI_MAPS_NO_LOCATION");
  const postal = nearestPostal(postals, loc);
  const parts = [postal ? lang("UI_MAPS_POSTAL", postal) : null, me ? formatDistance(distanceBetween(me, loc), lang) : null].filter(Boolean);
  return parts.join(" · ") || lang("UI_MAPS_LOCATED");
}
