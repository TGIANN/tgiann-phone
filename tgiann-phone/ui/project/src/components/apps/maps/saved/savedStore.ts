import { useEffect, useMemo, useSyncExternalStore } from "react";
import type { MapPlace, MapSelection, SavedPlace } from "@/types/maps";
import store from "@/app/store";
import { setMarkers } from "@/store/mapsSlice";
import { mapsSavedList, onSavedChange } from "@/components/apps/maps/mapsApi";

interface SavedState {
  places: SavedPlace[];
  loaded: boolean;
}

let state: SavedState = { places: [], loaded: false };
let loading = false;
const listeners = new Set<() => void>();

/** Saved place as the map / place card sees it. */
export const savedToPlace = (p: SavedPlace): MapPlace => ({ id: `saved:${p.id}`, name: p.name, x: p.x, y: p.y, icon: p.icon, description: p.note, source: "saved" });

function set(places: SavedPlace[]) {
  state = { places, loaded: true };
  listeners.forEach((l) => l());
  store.dispatch(setMarkers({ layer: "saved", markers: places.map((p) => ({ id: `saved:${p.id}`, x: p.x, y: p.y, kind: "saved" as const, label: p.name, icon: p.icon })) }));
}

onSavedChange((change) => {
  if (!state.loaded) return;
  if (change.type === "delete") set(state.places.filter((p) => p.id !== change.id));
  else set([change.place, ...state.places.filter((p) => p.id !== change.place.id)]);
});

/** Fetches the list (once per phone session unless forced). */
export function loadSavedPlaces(force = false) {
  if (loading || (state.loaded && !force)) return;
  loading = true;
  mapsSavedList()
    .then(set)
    .catch(() => set(state.places))
    .finally(() => {
      loading = false;
    });
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export function useSavedPlaces(): SavedState {
  return useSyncExternalStore(subscribe, () => state);
}

/** Keeps the map's "saved" marker layer filled; mount once in the Maps shell (the Saved tab mounts it too). */
export function useSavedLayer() {
  useEffect(() => {
    loadSavedPlaces(true);
  }, []);
}

/** A point this close to a saved place counts as that place (the card shows it as saved). */
const MATCH_M = 5;

/** The saved place a selection stands for: its own id (a "saved:<id>" place), else one within 5 m. */
export function findSaved(places: SavedPlace[], selection: MapSelection): SavedPlace | null {
  if ("id" in selection && selection.id.startsWith("saved:")) {
    const id = Number(selection.id.slice(6));
    const own = places.find((p) => p.id === id);
    if (own) return own;
  }
  return places.find((p) => Math.hypot(p.x - selection.x, p.y - selection.y) <= MATCH_M) ?? null;
}

export function useSavedMatch(selection: MapSelection): SavedPlace | null {
  const { places } = useSavedPlaces();
  return useMemo(() => findSaved(places, selection), [places, selection]);
}
