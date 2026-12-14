import type { MapMarker, MapPlace, MapPoint, PostalEntry } from "@/types/maps";
import { distance2d } from "@/lib/maps/crs";

export type SearchKind = "place" | "pin" | "saved" | "postal";

export interface SearchResult {
  key: string;
  kind: SearchKind;
  name: string;
  x: number;
  y: number;
  category?: string;
  icon?: string;
  color?: string;
  description?: string;
  /** Straight-line metres from the player; undefined without a position. */
  distance?: number;
  place?: MapPlace;
}

interface SearchSources {
  places: MapPlace[];
  saved: MapMarker[];
  postals: PostalEntry[];
  from: MapPoint | null;
  categoryLabel: (category: string) => string;
}

const MAX_RESULTS = 60;
const MAX_POSTALS = 8;
const NEARBY_COUNT = 40;

const norm = (text: string) => text.toLocaleLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

function score(query: string, name: string, extra: string): number {
  const n = norm(name);
  if (n === query) return 5;
  if (n.startsWith(query)) return 4;
  if (n.split(/[\s\-'.&]+/).some((word) => word.startsWith(query))) return 3;
  if (n.includes(query)) return 2;
  if (extra && norm(extra).includes(query)) return 1;
  return 0;
}

export function nearestPostal(postals: PostalEntry[], point: MapPoint): string | undefined {
  let best: string | undefined;
  let bestD = Infinity;
  for (const [code, x, y] of postals) {
    const d = (x - point.x) ** 2 + (y - point.y) ** 2;
    if (d < bestD) {
      bestD = d;
      best = code;
    }
  }
  return best;
}

/** Places, saved places and postals matching the query; an empty query lists the nearest places. */
export function searchMaps(rawQuery: string, { places, saved, postals, from, categoryLabel }: SearchSources): SearchResult[] {
  const query = norm(rawQuery.trim());
  const withDistance = (result: SearchResult): SearchResult => (from ? { ...result, distance: distance2d(from, result) } : result);
  const fromPlace = (place: MapPlace): SearchResult =>
    withDistance({ key: `p:${place.id}`, kind: place.source === "pin" ? "pin" : "place", name: place.name, x: place.x, y: place.y, category: place.category, icon: place.icon, color: place.color, description: place.description, place });
  const fromSaved = (marker: MapMarker): SearchResult => withDistance({ key: `s:${marker.id}`, kind: "saved", name: marker.label ?? "", x: marker.x, y: marker.y, icon: marker.icon });

  if (!query) {
    const nearby = [...saved.map(fromSaved), ...places.map(fromPlace)];
    if (from) nearby.sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0));
    return nearby.slice(0, NEARBY_COUNT);
  }

  const scored: { result: SearchResult; score: number }[] = [];
  for (const marker of saved) {
    const s = score(query, marker.label ?? "", "");
    if (s > 0) scored.push({ result: fromSaved(marker), score: s + 0.5 });
  }
  for (const place of places) {
    const s = score(query, place.name, `${place.category ? categoryLabel(place.category) : ""} ${place.description ?? ""}`);
    if (s > 0) scored.push({ result: fromPlace(place), score: s });
  }
  if (/^\d+$/.test(query)) {
    let count = 0;
    for (const [code, x, y] of postals) {
      if (!code.startsWith(query)) continue;
      scored.push({ result: withDistance({ key: `z:${code}`, kind: "postal", name: code, x, y }), score: code === query ? 6 : 3.5 });
      count += 1;
      if (count >= MAX_POSTALS) break;
    }
  }
  scored.sort((a, b) => b.score - a.score || (a.result.distance ?? 0) - (b.result.distance ?? 0));
  return scored.slice(0, MAX_RESULTS).map((entry) => entry.result);
}
