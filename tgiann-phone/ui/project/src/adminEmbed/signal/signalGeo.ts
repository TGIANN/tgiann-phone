import type { FeatureCollection, Polygon } from "geojson";
import type { Map as GlMap, GeoJSONSource, ImageSource } from "maplibre-gl";
import { toLngLat } from "@/lib/maps/crs";
import type { MapPoint } from "@/types/maps";
import { DEAD_ZONE_COLOR, SIGNAL_RINGS, ringRadius, type SignalSelection, type SignalTower, type SignalZone } from "@/adminEmbed/signal/signalTypes";

type Props = { kind: string; color?: string; selected?: number };

/** Circle of `radius` game meters as a closed lng/lat ring (the projection is uniform, so it stays round). */
function circleRing(center: MapPoint, radius: number, steps = 72): [number, number][] {
  const ring: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const angle = (i / steps) * Math.PI * 2;
    ring.push(toLngLat({ x: center.x + Math.cos(angle) * radius, y: center.y + Math.sin(angle) * radius }));
  }
  return ring;
}
type Collection = FeatureCollection<Polygon, Props>;

const TOWERS = "signal-towers";
const ZONES = "signal-zones";
const COVERAGE = "signal-coverage";
/** Coverage image: game area and cell size in meters */
const AREA = { minX: -4000, maxX: 4600, minY: -4000, maxY: 8000 };
const CELL = 40;
/** RGBA by bars (index = bars) */
const COVERAGE_RGBA: [number, number, number, number][] = [
  [0, 0, 0, 0],
  [229, 35, 35, 80],
  [255, 150, 40, 80],
  [255, 220, 60, 80],
  [54, 255, 159, 85],
];
const EMPTY_IMAGE = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";
const COLS = Math.ceil((AREA.maxX - AREA.minX) / CELL);
const ROWS = Math.ceil((AREA.maxY - AREA.minY) / CELL);
/** Coverage drawn on each map, by tower geometry (labels do not redraw it) */
const drawnKey = new WeakMap<GlMap, string>();

/** Coverage depends on these only, in id order: a rename (which re-sorts the list) does not redraw it. */
const geometryKey = (towers: SignalTower[]) =>
  [...towers]
    .sort((a, b) => Number(a.id) - Number(b.id))
    .map((t) => `${t.x},${t.y},${t.fullRange},${t.maxRange}`)
    .join("|");

/** Best tower bars over the whole map as a picture, one pixel per cell; each tower only walks the cells inside its range. */
function coverageImage(towers: SignalTower[]): string {
  const best = new Uint8Array(COLS * ROWS);
  for (const t of towers) {
    const full2 = t.fullRange ** 2;
    const max2 = t.maxRange ** 2;
    const span = t.maxRange - t.fullRange;
    const c0 = Math.max(0, Math.floor((t.x - t.maxRange - AREA.minX) / CELL));
    const c1 = Math.min(COLS - 1, Math.floor((t.x + t.maxRange - AREA.minX) / CELL));
    const r0 = Math.max(0, Math.floor((AREA.maxY - t.y - t.maxRange) / CELL));
    const r1 = Math.min(ROWS - 1, Math.floor((AREA.maxY - t.y + t.maxRange) / CELL));
    for (let row = r0; row <= r1; row++) {
      const dy2 = (AREA.maxY - (row + 0.5) * CELL - t.y) ** 2;
      if (dy2 >= max2) continue;
      for (let col = c0; col <= c1; col++) {
        const d2 = (AREA.minX + (col + 0.5) * CELL - t.x) ** 2 + dy2;
        if (d2 >= max2) continue;
        const bars = d2 <= full2 ? 4 : 3 - Math.floor(((Math.sqrt(d2) - t.fullRange) / span) * 3);
        const index = row * COLS + col;
        if (bars > best[index]) best[index] = bars;
      }
    }
  }
  const canvas = document.createElement("canvas");
  canvas.width = COLS;
  canvas.height = ROWS;
  const ctx = canvas.getContext("2d");
  if (!ctx) return EMPTY_IMAGE;
  const image = ctx.createImageData(COLS, ROWS);
  for (let index = 0; index < best.length; index++) {
    if (best[index]) image.data.set(COVERAGE_RGBA[best[index]], index * 4);
  }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL("image/png");
}

const coverageCorners = (): [[number, number], [number, number], [number, number], [number, number]] => [
  toLngLat({ x: AREA.minX, y: AREA.maxY }),
  toLngLat({ x: AREA.maxX, y: AREA.maxY }),
  toLngLat({ x: AREA.maxX, y: AREA.minY }),
  toLngLat({ x: AREA.minX, y: AREA.minY }),
];

/** Rings of the selected tower, one band per bar count. */
function towerFeatures(towers: SignalTower[], selection: SignalSelection): Collection {
  const features: Collection["features"] = [];
  const tower = selection?.kind === "tower" ? towers.find((t) => t.id === selection.id) : undefined;
  if (!tower) return { type: "FeatureCollection", features };
  SIGNAL_RINGS.forEach((ring, index) => {
    const outer = circleRing(tower, ringRadius(tower, ring.bars));
    const coordinates = index === 0 ? [outer] : [outer, circleRing(tower, ringRadius(tower, ring.bars + 1)).reverse()];
    features.push({ type: "Feature", properties: { kind: "band", color: ring.color }, geometry: { type: "Polygon", coordinates } });
  });
  return { type: "FeatureCollection", features };
}

function zoneFeatures(zones: SignalZone[], selection: SignalSelection): Collection {
  const features: Collection["features"] = [];
  for (const zone of zones) {
    if (zone.type !== "sphere" || !zone.radius) continue;
    const selected = selection?.kind === "zone" && selection.id === zone.id ? 1 : 0;
    features.push({ type: "Feature", properties: { kind: "zone", selected }, geometry: { type: "Polygon", coordinates: [circleRing(zone, zone.radius)] } });
  }
  return { type: "FeatureCollection", features };
}

/** Sources and layers of the signal map, added once the style loaded. */
export function addSignalLayers(map: GlMap) {
  const empty: Collection = { type: "FeatureCollection", features: [] };
  map.addSource(TOWERS, { type: "geojson", data: empty });
  map.addSource(ZONES, { type: "geojson", data: empty });
  map.addSource(COVERAGE, { type: "image", url: EMPTY_IMAGE, coordinates: coverageCorners() });
  map.addLayer({ id: COVERAGE, type: "raster", source: COVERAGE, paint: { "raster-resampling": "linear", "raster-fade-duration": 0 } });
  map.addLayer({ id: "signal-band", type: "fill", source: TOWERS, filter: ["==", ["get", "kind"], "band"], paint: { "fill-color": ["get", "color"], "fill-opacity": 0.12 } });
  map.addLayer({
    id: "signal-band-line",
    type: "line",
    source: TOWERS,
    filter: ["==", ["get", "kind"], "band"],
    paint: { "line-color": ["get", "color"], "line-opacity": 0.9, "line-width": 1.5 },
  });
  map.addLayer({
    id: "signal-zone",
    type: "fill",
    source: ZONES,
    paint: { "fill-color": DEAD_ZONE_COLOR, "fill-opacity": ["case", ["==", ["get", "selected"], 1], 0.36, 0.2] },
  });
  map.addLayer({
    id: "signal-zone-line",
    type: "line",
    source: ZONES,
    paint: { "line-color": DEAD_ZONE_COLOR, "line-opacity": ["case", ["==", ["get", "selected"], 1], 1, 0.6], "line-width": 1.5 },
  });
}

export function updateSignalLayers(map: GlMap, towers: SignalTower[], zones: SignalZone[], selection: SignalSelection) {
  const key = geometryKey(towers);
  if (drawnKey.get(map) !== key) {
    drawnKey.set(map, key);
    (map.getSource(COVERAGE) as ImageSource | undefined)?.updateImage({ url: coverageImage(towers), coordinates: coverageCorners() });
  }
  (map.getSource(TOWERS) as GeoJSONSource | undefined)?.setData(towerFeatures(towers, selection));
  (map.getSource(ZONES) as GeoJSONSource | undefined)?.setData(zoneFeatures(zones, selection));
}
