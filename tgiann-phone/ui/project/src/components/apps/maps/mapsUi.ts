import { useSyncExternalStore } from "react";
import type { Map as GlMap } from "maplibre-gl";

export interface MapsUiState {
  /** How the selected point shows: the small card over the map or the full place card. */
  placeView: "preview" | "details";
  /** Route screen open (the route itself lives in the store). */
  routeView: boolean;
  /** Map keeps the player centred while they move. */
  following: boolean;
  /** Name of the route's destination for the route screen. */
  routeLabel: string | null;
}

let state: MapsUiState = { placeView: "details", routeView: false, following: false, routeLabel: null };
const listeners = new Set<() => void>();

export function setMapsUi(patch: Partial<MapsUiState>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

export const getMapsUi = () => state;

/** Where the player sits on screen while followed: lower on the route screen, like a navigation view. */
export const followAnchor = () => (state.routeView ? 0.62 : 0.5);

export const subscribeMapsUi = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export function useMapsUi<T>(select: (s: MapsUiState) => T): T {
  return useSyncExternalStore(subscribeMapsUi, () => select(state));
}

/** The live MapLibre map of the Maps screen (controls and focus requests drive it imperatively). */
export const mapsMap: { current: GlMap | null } = { current: null };

export function resetMapsUi() {
  state = { placeView: "details", routeView: false, following: false, routeLabel: state.routeLabel };
  listeners.forEach((listener) => listener());
}
