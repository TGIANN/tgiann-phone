import { Map as GlMap, type Marker } from "maplibre-gl";
import store from "@/app/store";
import type { MapPoint, MapPosition, MapStyle } from "@/types/maps";
import { baseMapOptions, clampZoom, DEFAULT_ZOOM, isFinitePoint, MAX_ZOOM, MIN_ZOOM, toGlZoom, toLngLat } from "@/lib/maps/crs";
import { applyGameStyle, gameMapStyle, MAP_STYLES } from "@/lib/maps/tiles";
import { ensureMapCss } from "@/lib/maps/mapCss";
import { htmlMarker, locationMarkerHtml, selfMarkerHtml } from "@/lib/maps/markerHtml";
import { gameZoom } from "@/lib/maps/view";
import { acquireMapsTracking } from "@/lib/maps/tracking";
import { mapsClient } from "@/lib/maps/mapsClient";
import { setMapsBoot } from "@/store/mapsSlice";

type GameMapPosition = [y: number, x: number] | { x: number; y: number };

interface GameMapOptions {
  allowMoving?: boolean;
  center?: GameMapPosition;
  minZoom?: number;
  maxZoom?: number;
  defaultZoom?: number;
}

interface GameMapLocation {
  id: number;
  title?: string;
  image?: string;
  coords: { x: number; y: number };
}

const MAPS = ["losSantos"];
const DRAG_SLOP_PX = 3;
const WATCH_MS = 1000;

const escapeHtml = (text: string) => text.replace(/[&"<>]/g, (c) => ({ "&": "&amp;", '"': "&quot;", "<": "&lt;", ">": "&gt;" })[c] ?? c);

function parsePosition(pos: unknown): MapPoint | null {
  if (Array.isArray(pos)) {
    const point = { x: Number(pos[1]), y: Number(pos[0]) };
    return isFinitePoint(point) ? point : null;
  }
  const obj = pos as { x?: unknown; y?: unknown } | null;
  const point = { x: Number(obj?.x), y: Number(obj?.y) };
  return isFinitePoint(point) ? point : null;
}

/** LB `components.GameMap`: the Maps map module mounted into a custom app's own element (its iframe document). */
export class GameMap {
  ready: Promise<void>;
  currentCoords: MapPoint | null = null;
  private readonly container: HTMLElement;
  private readonly doc: Document;
  private readonly map: GlMap;
  private readonly minZoom: number;
  private readonly maxZoom: number;
  private style: MapStyle | null = null;
  private appliedStyle: MapStyle;
  private appliedTiles: string;
  private locations = new Map<number, { location: GameMapLocation; marker: Marker }>();
  private nextId = 1;
  private self: Marker | null = null;
  private releaseTracking: (() => void) | null = null;
  private lastPosition: MapPosition | null = null;
  private readonly unsubscribe: () => void;
  private readonly observer: ResizeObserver | null;
  private readonly watchdog: number;
  private readonly detachDrag: () => void;
  private destroyed = false;

  constructor(container: HTMLElement, options: GameMapOptions = {}) {
    this.container = container;
    const doc = container.ownerDocument ?? document;
    this.doc = doc;
    ensureMapCss(doc);
    this.minZoom = clampZoom(options.minZoom ?? MIN_ZOOM);
    this.maxZoom = Math.max(this.minZoom, clampZoom(options.maxZoom ?? MAX_ZOOM));
    const state = store.getState();
    this.lastPosition = state.maps.position;
    this.currentCoords = this.lastPosition ? { x: this.lastPosition.x, y: this.lastPosition.y } : null;
    const center = parsePosition(options.center) ?? this.currentCoords ?? { x: 0, y: 0 };
    const zoom = clampZoom(options.defaultZoom ?? DEFAULT_ZOOM, this.minZoom, this.maxZoom);
    const moving = options.allowMoving !== false;
    const sameDocument = doc === document;

    container.classList.add("maps-map");
    this.appliedStyle = this.effectiveStyle();
    this.appliedTiles = `${state.maps.tileUrl}|${state.maps.maxNativeZoom}`;
    this.map = new GlMap({
      ...baseMapOptions(center, zoom),
      container,
      style: gameMapStyle(this.appliedStyle, { tileUrl: state.maps.tileUrl, maxNativeZoom: state.maps.maxNativeZoom }),
      minZoom: toGlZoom(this.minZoom),
      maxZoom: toGlZoom(this.maxZoom),
      // MapLibre's drag listens on the phone document, which never sees pointer moves inside an iframe: the iframe case pans itself
      dragPan: moving && sameDocument,
      scrollZoom: moving,
      doubleClickZoom: moving,
      touchZoomRotate: false,
      trackResize: false,
    });
    this.map.on("style.load", () => applyGameStyle(this.map, this.appliedStyle));

    this.detachDrag = moving && !sameDocument ? this.attachFrameDrag() : () => {};
    this.unsubscribe = store.subscribe(() => this.sync());
    const Observer = (doc.defaultView as (Window & typeof globalThis) | null)?.ResizeObserver;
    this.observer = Observer ? new Observer(() => this.map.resize()) : null;
    this.observer?.observe(container);
    this.watchdog = window.setInterval(() => {
      if (!container.isConnected) this.destroy();
    }, WATCH_MS);
    const booted = this.lastPosition !== null ? Promise.resolve() : mapsClient.boot().then((res) => {
      if (res && !this.destroyed) store.dispatch(setMapsBoot(res));
    }, () => undefined);
    const loaded = new Promise<void>((resolve) => (this.map.loaded() ? resolve() : this.map.once("load", () => resolve())));
    this.ready = booted.then(() => loaded);
  }

  private effectiveStyle(): MapStyle {
    return this.style ?? (store.getState().settings.theme === "dark" ? "night" : "day");
  }

  private applyStyle() {
    const next = this.effectiveStyle();
    const { tileUrl, maxNativeZoom } = store.getState().maps;
    const tiles = `${tileUrl}|${maxNativeZoom}`;
    if (next === this.appliedStyle && tiles === this.appliedTiles) return;
    const styleChanged = next !== this.appliedStyle;
    this.appliedStyle = next;
    if (tiles !== this.appliedTiles) {
      this.appliedTiles = tiles;
      this.map.setStyle(gameMapStyle(next, { tileUrl, maxNativeZoom }), { diff: false });
    } else {
      applyGameStyle(this.map, next);
    }
    if (this.self && styleChanged) {
      this.self.getElement().innerHTML = selfMarkerHtml(next === "night");
      this.updateSelf();
    }
  }

  private sync() {
    if (this.destroyed) return;
    const position = store.getState().maps.position;
    if (position !== this.lastPosition) {
      this.lastPosition = position;
      this.currentCoords = position ? { x: position.x, y: position.y } : null;
      this.updateSelf();
    }
    this.applyStyle();
  }

  private updateSelf() {
    const position = this.lastPosition;
    if (!this.self || !position) return;
    this.self.setLngLat(toLngLat(position));
    this.self.setOpacity("1");
    const arrow = this.self.getElement().querySelector<HTMLElement>(".maps-self-arrow");
    if (arrow) arrow.style.transform = `rotate(${Math.round(position.heading ?? 0)}deg)`;
  }

  private attachFrameDrag(): () => void {
    const el = this.container;
    let drag: { id: number; x: number; y: number; moved: boolean } | null = null;
    const down = (e: PointerEvent) => {
      if (e.button === 0) drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
    };
    const move = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (!drag.moved) {
        if (Math.abs(dx) < DRAG_SLOP_PX && Math.abs(dy) < DRAG_SLOP_PX) return;
        drag.moved = true;
        el.setPointerCapture(e.pointerId);
      }
      drag.x = e.clientX;
      drag.y = e.clientY;
      this.map.panBy([-dx, -dy], { duration: 0 });
    };
    const up = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (drag.moved && el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
      drag = null;
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
  }

  setZoom(zoomLevel: number): boolean {
    if (this.destroyed || !Number.isFinite(zoomLevel)) return false;
    this.map.setZoom(toGlZoom(clampZoom(zoomLevel, this.minZoom, this.maxZoom)));
    return true;
  }

  getZoom(): number | null {
    return this.destroyed ? null : Math.round(gameZoom(this.map));
  }

  setPosition(position: GameMapPosition, zoomLevel?: number): boolean {
    const point = parsePosition(position);
    if (this.destroyed || !point) return false;
    const zoom = zoomLevel !== undefined && Number.isFinite(zoomLevel) ? toGlZoom(clampZoom(zoomLevel, this.minZoom, this.maxZoom)) : this.map.getZoom();
    this.map.jumpTo({ center: toLngLat(point), zoom });
    return true;
  }

  getMaps(): string[] {
    return [...MAPS];
  }

  setMap(map: string | { id?: string }): boolean {
    const id = typeof map === "string" ? map : map?.id;
    return typeof id === "string" && MAPS.includes(id);
  }

  cycleMap(): string | null {
    return MAPS[0] ?? null;
  }

  getStyles(): string[] {
    return [...MAP_STYLES];
  }

  setStyle(style: string): boolean {
    if (this.destroyed || !MAP_STYLES.includes(style as MapStyle)) return false;
    this.style = style as MapStyle;
    this.applyStyle();
    return true;
  }

  cycleStyle(): string | null {
    if (this.destroyed) return null;
    const next = MAP_STYLES[(MAP_STYLES.indexOf(this.appliedStyle) + 1) % MAP_STYLES.length];
    this.setStyle(next);
    return next;
  }

  setShowSelf(show: boolean): Promise<void> {
    if (this.destroyed) return Promise.resolve();
    if (show && !this.self) {
      this.releaseTracking = acquireMapsTracking();
      const position = this.lastPosition;
      this.self = htmlMarker(selfMarkerHtml(this.appliedStyle === "night"), { zIndex: 1000, doc: this.doc }).setLngLat(position ? toLngLat(position) : this.map.getCenter());
      this.self.getElement().style.pointerEvents = "none";
      this.self.addTo(this.map);
      if (!position) this.self.setOpacity("0");
      this.updateSelf();
    } else if (!show && this.self) {
      this.self.remove();
      this.self = null;
      this.releaseTracking?.();
      this.releaseTracking = null;
    }
    return Promise.resolve();
  }

  addLocation(data: { title?: string; image?: string; coords: GameMapPosition }): GameMapLocation | null {
    const point = parsePosition(data?.coords);
    if (this.destroyed || !point) return null;
    const location: GameMapLocation = { id: this.nextId++, coords: point };
    if (typeof data.title === "string") location.title = data.title;
    if (typeof data.image === "string" && data.image) location.image = data.image;
    const title = location.title ? `<span class="maps-marker-title">${escapeHtml(location.title)}</span>` : "";
    const marker = htmlMarker(locationMarkerHtml(location.image) + title, { doc: this.doc }).setLngLat(toLngLat(point)).addTo(this.map);
    this.locations.set(location.id, { location, marker });
    return location;
  }

  removeLocation(location: number | { id?: number }): boolean {
    const id = typeof location === "number" ? location : location?.id;
    const entry = typeof id === "number" ? this.locations.get(id) : undefined;
    if (!entry || id === undefined) return false;
    entry.marker.remove();
    this.locations.delete(id);
    return true;
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    window.clearInterval(this.watchdog);
    this.unsubscribe();
    this.observer?.disconnect();
    this.detachDrag();
    this.releaseTracking?.();
    this.releaseTracking = null;
    this.locations.clear();
    this.self = null;
    this.map.remove();
    this.container.classList.remove("maps-map");
  }
}
