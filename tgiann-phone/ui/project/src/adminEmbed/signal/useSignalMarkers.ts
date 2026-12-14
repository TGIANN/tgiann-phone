import { useEffect, useRef } from "react";
import { Marker, type Map as GlMap } from "maplibre-gl";
import { fromLngLat, toLngLat } from "@/lib/maps/crs";
import type { MapPoint } from "@/types/maps";
import { DEAD_ZONE_COLOR, SIGNAL_RINGS, type SignalKind, type SignalSelection, type SignalTower, type SignalZone } from "@/adminEmbed/signal/signalTypes";

type Shape = "tower" | "sphere" | "mlo";

interface Entry {
  marker: Marker;
  dot: HTMLSpanElement;
  title: HTMLSpanElement;
  kind: SignalKind;
  id: string;
  /** held by the mouse: a records message meanwhile must not put it back */
  dragging: boolean;
}

const keyOf = (kind: SignalKind, id: string) => `${kind}:${id}`;

function createEntry(kind: SignalKind, id: string, onSelect: (kind: SignalKind, id: string) => void, onMove: (kind: SignalKind, id: string, point: MapPoint) => void): Entry {
  const el = document.createElement("div");
  el.className = "group relative flex cursor-pointer items-center justify-center";
  const dot = document.createElement("span");
  dot.className = "block transition-[width,height,border-color] duration-150";
  const title = document.createElement("span");
  title.className =
    "pointer-events-none absolute bottom-[1.6vh] left-1/2 rounded-full bg-[#1b1b1b] px-[0.9vh] py-[0.35vh] text-[1vh] font-semibold whitespace-nowrap text-white opacity-0 transition-opacity duration-150 -translate-x-1/2 group-hover:opacity-100";
  el.append(dot, title);
  el.addEventListener("click", (event) => {
    event.stopPropagation();
    onSelect(kind, id);
  });
  const marker = new Marker({ element: el, anchor: "center" });
  const entry: Entry = { marker, dot, title, kind, id, dragging: false };
  marker.on("dragstart", () => (entry.dragging = true));
  marker.on("dragend", () => {
    entry.dragging = false;
    onMove(kind, id, fromLngLat(marker.getLngLat()));
  });
  return entry;
}

function paint(entry: Entry, shape: Shape, label: string, selected: boolean) {
  const size = selected ? "2vh" : shape === "tower" ? "1.3vh" : "1.1vh";
  const style = entry.dot.style;
  style.width = size;
  style.height = size;
  style.borderRadius = shape === "mlo" ? "0.3vh" : "50%";
  style.background = shape === "tower" ? SIGNAL_RINGS[0].color : DEAD_ZONE_COLOR;
  style.border = `0.2vh solid ${selected ? "#ffffff" : "#0e0e0e"}`;
  entry.title.textContent = label;
  entry.title.style.opacity = selected ? "1" : "";
  entry.marker.getElement().style.zIndex = selected ? "3" : shape === "tower" ? "2" : "1";
  // an interior zone sits on its interior origin: dragging would not move the interior
  entry.marker.setDraggable(selected && shape !== "mlo");
}

/** DOM markers for towers and dead zones: click selects, the selected one can be dragged to a new spot. */
export function useSignalMarkers(
  map: GlMap | null,
  towers: SignalTower[],
  zones: SignalZone[],
  selection: SignalSelection,
  onSelect: (kind: SignalKind, id: string) => void,
  onMove: (kind: SignalKind, id: string, point: MapPoint) => void,
) {
  const entries = useRef(new Map<string, Entry>());
  const handlers = useRef({ onSelect, onMove });
  useEffect(() => {
    handlers.current = { onSelect, onMove };
  });

  useEffect(() => {
    if (!map) return;
    const list = entries.current;
    const seen = new Set<string>();
    const place = (kind: SignalKind, id: string, point: MapPoint, shape: Shape, label: string) => {
      const key = keyOf(kind, id);
      seen.add(key);
      let entry = list.get(key);
      if (!entry) {
        entry = createEntry(
          kind,
          id,
          (k, i) => handlers.current.onSelect(k, i),
          (k, i, p) => handlers.current.onMove(k, i, p),
        );
        entry.marker.setLngLat(toLngLat(point)).addTo(map);
        list.set(key, entry);
      } else if (!entry.dragging) {
        entry.marker.setLngLat(toLngLat(point));
      }
      paint(entry, shape, label, selection?.kind === kind && selection.id === id);
    };
    for (const zone of zones) place("zone", zone.id, zone, zone.type, zone.label);
    for (const tower of towers) place("tower", tower.id, tower, "tower", tower.label);
    for (const [key, entry] of list) {
      if (seen.has(key)) continue;
      entry.marker.remove();
      list.delete(key);
    }
  }, [map, towers, zones, selection]);

  useEffect(() => {
    const list = entries.current;
    return () => {
      for (const entry of list.values()) entry.marker.remove();
      list.clear();
    };
  }, [map]);
}
