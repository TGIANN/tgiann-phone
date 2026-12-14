import maplibreCss from "maplibre-gl/dist/maplibre-gl.css?inline";

const STYLE_ID = "tgiann-maps-map-css";

/** MapLibre's container rule without weight on `position`: a custom app's own absolute/fixed map box keeps its place. */
const BASE_CSS = maplibreCss.replace(/(\.maplibregl-map\s*\{[^}]*?)position:\s*relative;?/, "$1") + ":where(.maplibregl-map){position:relative}";

/** MapLibre overrides for the game map: markers carry no default box, place markers thin out at the lowest zoom, location titles show on hover. */
const MAP_CSS = `
.maps-map { outline: none; font: inherit; touch-action: none; }
.maps-map .maplibregl-canvas { outline: none; }
.maps-map .maplibregl-marker { width: 0; height: 0; }
.maps-map[data-zoom="2"] .maplibregl-marker[data-kind="place"] { display: none; }
.maps-map .maps-marker-title { position: absolute; left: 0; bottom: 30px; transform: translateX(-50%); white-space: nowrap; pointer-events: none; opacity: 0;
  font: 600 12px/1.3 Inter, system-ui, sans-serif; color: #1c1c1e; background: #fff; border-radius: 999px; padding: 4px 10px; box-shadow: 0 4px 12px rgba(0,0,0,0.25); }
.maps-map .maplibregl-marker:hover .maps-marker-title { opacity: 1; }
`;

/** Injects MapLibre's stylesheet and the overrides once per document (the phone page or a custom app iframe). */
export function ensureMapCss(doc: Document = document) {
  if (doc.getElementById(STYLE_ID)) return;
  const style = doc.createElement("style");
  style.id = STYLE_ID;
  style.textContent = BASE_CSS + MAP_CSS;
  (doc.head ?? doc.documentElement).appendChild(style);
}
