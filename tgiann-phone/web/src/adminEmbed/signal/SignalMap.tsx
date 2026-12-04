import { useEffect, useRef, useState } from "react";
import { Map as GlMap, Marker } from "maplibre-gl";
import { baseMapOptions, fromLngLat, toGlZoom, toLngLat } from "@/lib/maps/crs";
import { applyGameStyle, gameMapStyle } from "@/lib/maps/tiles";
import { ensureMapCss } from "@/lib/maps/mapCss";
import type { MapPoint, MapStyle } from "@/types/maps";
import { addSignalLayers, updateSignalLayers } from "@/adminEmbed/signal/signalGeo";
import { useSignalMarkers } from "@/adminEmbed/signal/useSignalMarkers";
import SignalContextMenu from "@/adminEmbed/signal/SignalContextMenu";
import type { SignalKind, SignalMapAction, SignalSelection, SignalTool, SignalTower, SignalZone } from "@/adminEmbed/signal/signalTypes";

const START: MapPoint = { x: 0, y: -600 };
const START_ZOOM = 3;
const FOCUS_ZOOM = 4.5;

/** Game map with the tower ranges and dead zones; clicks select or place, the selected marker drags. */
export default function SignalMap({
  towers,
  zones,
  selection,
  tool,
  style,
  tiles,
  here,
  focus,
  onSelect,
  onPlace,
  onMove,
  onMenu,
}: {
  towers: SignalTower[];
  zones: SignalZone[];
  selection: SignalSelection;
  tool: SignalTool;
  style: MapStyle;
  /** the server's own map pictures (config.maps), read once when the map starts */
  tiles: { tileUrl?: string; maxNativeZoom: number };
  here: MapPoint | null;
  /** changes when the map should move to a point (list click, locate me) */
  focus: { point: MapPoint; seq: number } | null;
  onSelect: (selection: SignalSelection) => void;
  onPlace: (point: MapPoint) => void;
  onMove: (kind: SignalKind, id: string, point: MapPoint) => void;
  onMenu: (action: SignalMapAction, point: MapPoint) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<GlMap | null>(null);
  const [loaded, setLoaded] = useState(false);
  const toolRef = useRef(tool);
  const handlers = useRef({ onSelect, onPlace });
  const initial = useRef({ style, tiles });
  const [menu, setMenu] = useState<{ left: number; top: number; point: MapPoint } | null>(null);

  useEffect(() => {
    toolRef.current = tool;
    handlers.current = { onSelect, onPlace };
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    ensureMapCss();
    const { style: firstStyle, tiles: firstTiles } = initial.current;
    const instance = new GlMap({ container, style: gameMapStyle(firstStyle, firstTiles), ...baseMapOptions(START, START_ZOOM), doubleClickZoom: false });
    instance.on("load", () => {
      addSignalLayers(instance);
      setLoaded(true);
    });
    instance.on("click", (event) => {
      if (toolRef.current === "select") handlers.current.onSelect(null);
      else handlers.current.onPlace(fromLngLat(event.lngLat));
    });
    // FiveM's CEF sends no contextmenu event: the menu opens on right button up
    instance.on("mouseup", (event) => {
      if (event.originalEvent.button !== 2) return;
      setMenu({ left: event.point.x, top: event.point.y, point: fromLngLat(event.lngLat) });
    });
    instance.on("movestart", () => setMenu(null));
    const observer = new ResizeObserver(() => instance.resize());
    observer.observe(container);
    setMap(instance);
    return () => {
      observer.disconnect();
      instance.remove();
      setMap(null);
      setLoaded(false);
    };
  }, []);

  useEffect(() => {
    if (map && loaded) applyGameStyle(map, style);
  }, [map, loaded, style]);

  useEffect(() => {
    if (map && loaded) updateSignalLayers(map, towers, zones, selection);
  }, [map, loaded, towers, zones, selection]);

  useEffect(() => {
    if (map) map.getCanvas().style.cursor = tool === "select" ? "" : "crosshair";
  }, [map, tool]);

  useEffect(() => {
    if (!map || !focus) return;
    map.easeTo({ center: toLngLat(focus.point), zoom: Math.max(map.getZoom(), toGlZoom(FOCUS_ZOOM)), duration: 450 });
  }, [map, focus]);

  useEffect(() => {
    if (!map || !here) return;
    const el = document.createElement("span");
    el.className = "block size-[1.4vh] rounded-full border-[0.25vh] border-white bg-[#2f8cff] [box-shadow:0_0_0_0.5vh_rgba(47,140,255,0.25)]";
    const marker = new Marker({ element: el, anchor: "center" }).setLngLat(toLngLat(here)).addTo(map);
    marker.getElement().style.zIndex = "4";
    marker.getElement().style.pointerEvents = "none";
    return () => void marker.remove();
  }, [map, here]);

  useSignalMarkers(map, towers, zones, selection, (kind, id) => onSelect({ kind, id }), onMove);

  // MapLibre's unlayered CSS makes its container position: relative over Tailwind, so the absolute box is a wrapper
  return (
    <div className="absolute inset-0 overflow-hidden">
      <div ref={containerRef} className="h-full w-full" />
      <SignalContextMenu
        at={menu}
        onClose={() => setMenu(null)}
        onAction={(action) => {
          if (menu) onMenu(action, menu.point);
          setMenu(null);
        }}
      />
    </div>
  );
}
