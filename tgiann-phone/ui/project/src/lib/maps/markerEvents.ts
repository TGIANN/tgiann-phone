import type { MapMarker } from "@/types/maps";

export type MarkerClickHandler = (marker: MapMarker, layer: string) => void;

const handlers = new Set<MarkerClickHandler>();

/** Clicks on markers that carry an `onClickAction` go to the layer owners (Find, Saved...) instead of the default selection. */
export function subscribeMarkerClick(handler: MarkerClickHandler): () => void {
  handlers.add(handler);
  return () => {
    handlers.delete(handler);
  };
}

export function emitMarkerClick(marker: MapMarker, layer: string) {
  handlers.forEach((handler) => handler(marker, layer));
}

const tapHandlers = new Set<() => void>();

/** A plain tap on the map (not a marker, not the end of a drag): open cards close. */
export function subscribeMapTap(handler: () => void): () => void {
  tapHandlers.add(handler);
  return () => {
    tapHandlers.delete(handler);
  };
}

export function emitMapTap() {
  tapHandlers.forEach((handler) => handler());
}
