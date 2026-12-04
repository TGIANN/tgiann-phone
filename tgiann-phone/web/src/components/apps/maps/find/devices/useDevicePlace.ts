import type { PhoneDevice } from "@/types/maps";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { formatDistance } from "@/lib/maps/format";
import { distanceBetween, nearestPostal, timeAgo } from "@/components/apps/maps/find/findFormat";

export const hasPosition = (d: PhoneDevice): d is PhoneDevice & { x: number; y: number } => typeof d.x === "number" && typeof d.y === "number";

/** Device location line ("Postal 8012 · 1.2 km") and its freshness ("Now" / "Last seen 2 h ago"). */
export function useDevicePlace(device: PhoneDevice, now: number) {
  const lang = useLang();
  const me = useAppSelector((s) => s.maps.position);
  const postals = useAppSelector((s) => s.maps.postals);
  if (!hasPosition(device)) return { place: lang("UI_MAPS_NO_LOCATION"), seen: device.online ? lang("UI_MAPS_ONLINE") : lang("UI_MAPS_OFFLINE") };
  const postal = nearestPostal(postals, device);
  const place = [postal ? lang("UI_MAPS_POSTAL", postal) : null, me && !device.isThis ? formatDistance(distanceBetween(me, device), lang) : null].filter(Boolean).join(" · ") || lang("UI_MAPS_LOCATED");
  const age = device.updatedAt ? timeAgo(device.updatedAt, lang, now) : lang("UI_MAPS_OFFLINE");
  return { place, seen: device.online ? age : lang("UI_MAPS_LAST_SEEN", age) };
}
