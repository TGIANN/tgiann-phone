/* Displacement maps and the SVG filters that use them. A map is two gradients with a blurred flat rounded rect in
 * the middle (R = x offset, B = y offset, 128 = still), drawn on a canvas once per quantized size. Filters are
 * reference counted; unused ones stay in an LRU of MAX_IDLE and are removed (node and blob URL) past it. */

export interface MapSpec {
  /** Map canvas size (quantized). */
  width: number;
  height: number;
  /** Corner radii in px: top left, top right, bottom right, bottom left. */
  radii: [number, number, number, number];
  border: number;
  mapBlur: number;
}

/** Exact element size the map is stretched over: a map smaller than the element leaves an edge strip with the
 *  strongest displacement, which pulls black from outside the element. */
export interface FilterBox {
  width: number;
  height: number;
}

const SVG_NS = "http://www.w3.org/2000/svg";
const MAX_IDLE = 32;
/** Map decode wait before the filter is used, so the first frame is not a flat blur. */
const DECODE_WAIT_MS = 250;
const CHANNEL_ONLY = [
  "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0",
  "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0",
  "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0",
];

export const mapKey = (m: MapSpec) => `${m.width}|${m.height}|${m.radii.join(",")}|${m.border}|${m.mapBlur}`;
export const filterKey = (m: MapSpec, box: FilterBox, scales: number[]) =>
  `${mapKey(m)}|${box.width}x${box.height}|${scales.join(",")}`;

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, radii: number[]) {
  const [tl, tr, br, bl] = radii.map((r) => Math.max(0, Math.min(r, w / 2, h / 2)));
  ctx.beginPath();
  ctx.moveTo(x + tl, y);
  ctx.arcTo(x + w, y, x + w, y + h, tr);
  ctx.arcTo(x + w, y + h, x, y + h, br);
  ctx.arcTo(x, y + h, x, y, bl);
  ctx.arcTo(x, y, x + w, y, tl);
  ctx.closePath();
}

function drawMap({ width, height, radii, border, mapBlur }: MapSpec): HTMLCanvasElement | null {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const gx = ctx.createLinearGradient(0, 0, width, 0);
  gx.addColorStop(0, "rgb(0,0,0)");
  gx.addColorStop(1, "rgb(255,0,0)");
  ctx.fillStyle = gx;
  ctx.fillRect(0, 0, width, height);
  const gy = ctx.createLinearGradient(0, 0, 0, height);
  gy.addColorStop(0, "rgb(0,0,0)");
  gy.addColorStop(1, "rgb(0,0,255)");
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = gy;
  ctx.fillRect(0, 0, width, height);
  ctx.globalCompositeOperation = "source-over";
  const inset = border * Math.min(width, height);
  ctx.filter = `blur(${mapBlur}px)`;
  ctx.fillStyle = "rgba(128,128,128,0.93)";
  roundedRect(ctx, inset, inset, width - inset * 2, height - inset * 2, radii.map((r) => Math.max(r - inset, 2)));
  ctx.fill();
  ctx.filter = "none";
  return canvas;
}

interface MapEntry {
  url: Promise<string | null>;
  users: number;
}

interface FilterEntry {
  id: Promise<string | null>;
  node: SVGFilterElement | null;
  mapKey: string;
  refs: number;
  lastUsed: number;
}

const maps = new Map<string, MapEntry>();
const filters = new Map<string, FilterEntry>();
let svgRoot: SVGSVGElement | null = null;
let seq = 0;

function root() {
  if (svgRoot?.isConnected) return svgRoot;
  svgRoot = document.createElementNS(SVG_NS, "svg");
  svgRoot.setAttribute("aria-hidden", "true");
  svgRoot.setAttribute("width", "0");
  svgRoot.setAttribute("height", "0");
  svgRoot.style.position = "absolute";
  svgRoot.style.pointerEvents = "none";
  document.body.appendChild(svgRoot);
  return svgRoot;
}

function svgEl(tag: string, attrs: Record<string, string | number>) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, String(value));
  return el;
}

function mapUrl(spec: MapSpec): MapEntry {
  const key = mapKey(spec);
  let entry = maps.get(key);
  if (!entry) {
    entry = {
      users: 0,
      url: (async () => {
        const canvas = drawMap(spec);
        if (!canvas) return null;
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve));
        if (!blob) return null;
        const url = URL.createObjectURL(blob);
        const img = new Image();
        img.src = url;
        await Promise.race([img.decode().catch(() => undefined), new Promise((r) => setTimeout(r, DECODE_WAIT_MS))]);
        return url;
      })(),
    };
    maps.set(key, entry);
  }
  return entry;
}

function buildFilter(box: FilterBox, href: string, scales: number[]): SVGFilterElement {
  const id = `tgi-glass-${++seq}`;
  const filter = svgEl("filter", {
    id,
    "color-interpolation-filters": "sRGB",
    x: 0,
    y: 0,
    width: "100%",
    height: "100%",
  }) as SVGFilterElement;
  filter.appendChild(
    svgEl("feImage", {
      href,
      x: 0,
      y: 0,
      width: box.width,
      height: box.height,
      preserveAspectRatio: "none",
      result: "map",
    }),
  );
  const displace = (scale: number, result?: string) =>
    svgEl("feDisplacementMap", {
      in: "SourceGraphic",
      in2: "map",
      scale,
      xChannelSelector: "R",
      yChannelSelector: "B",
      ...(result ? { result } : {}),
    });
  if (scales.length === 1) filter.appendChild(displace(scales[0]));
  else {
    scales.forEach((scale, i) => {
      filter.appendChild(displace(scale, `d${i}`));
      filter.appendChild(svgEl("feColorMatrix", { in: `d${i}`, type: "matrix", values: CHANNEL_ONLY[i], result: `c${i}` }));
    });
    filter.appendChild(svgEl("feBlend", { in: "c0", in2: "c1", mode: "screen", result: "c01" }));
    filter.appendChild(svgEl("feBlend", { in: "c01", in2: "c2", mode: "screen" }));
  }
  root().appendChild(filter);
  return filter;
}

/** Drops idle filters past the LRU size, then maps no filter uses any more. */
function evict() {
  const idle = [...filters.entries()].filter(([, f]) => f.refs === 0).sort((a, b) => a[1].lastUsed - b[1].lastUsed);
  for (const [key, entry] of idle.slice(0, Math.max(0, idle.length - MAX_IDLE))) {
    entry.node?.remove();
    filters.delete(key);
    const map = maps.get(entry.mapKey);
    if (map && --map.users <= 0) {
      maps.delete(entry.mapKey);
      void map.url.then((url) => url && URL.revokeObjectURL(url));
    }
  }
}

const pinned = new Set<string>();

/** Draws a map ahead of use and keeps it for the whole session (never evicted). */
export function prewarmMap(spec: MapSpec): Promise<string | null> {
  const key = mapKey(spec);
  const map = mapUrl(spec);
  if (!pinned.has(key)) {
    pinned.add(key);
    map.users++;
  }
  return map.url;
}

/** Takes a reference to a filter; resolves its id (null when it could not be made). */
export function acquireFilter(spec: MapSpec, box: FilterBox, scales: number[]): Promise<string | null> {
  const key = filterKey(spec, box, scales);
  let entry = filters.get(key);
  if (!entry) {
    const map = mapUrl(spec);
    map.users++;
    const created: FilterEntry = { id: Promise.resolve(null), node: null, mapKey: mapKey(spec), refs: 0, lastUsed: 0 };
    created.id = map.url.then((href) => {
      if (!href || !filters.has(key)) return null;
      created.node = buildFilter(box, href, scales);
      return created.node.id;
    });
    filters.set(key, created);
    entry = created;
  }
  entry.refs++;
  entry.lastUsed = performance.now();
  return entry.id;
}

export function releaseFilter(key: string) {
  const entry = filters.get(key);
  if (!entry) return;
  entry.refs = Math.max(0, entry.refs - 1);
  entry.lastUsed = performance.now();
  if (entry.refs === 0) evict();
}
