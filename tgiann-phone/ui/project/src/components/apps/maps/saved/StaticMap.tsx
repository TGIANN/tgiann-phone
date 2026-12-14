import { SEA_TILES } from "@/lib/maps/seaTiles";
import { useState, type ReactNode } from "react";
import { MapPin } from "lucide-react";
import type { MapStyle } from "@/types/maps";
import { cn } from "@/lib/utils";
import { BUILTIN_TILE_TEMPLATE } from "@/lib/maps/tileSource";

// Same numbers as lib/maps/crs + lib/maps/tiles; tiles imports MapLibre, which chat bubbles must not pull in
const GAME_MIN_X = -4140;
const GAME_MAX_X = 4860;
const GAME_MIN_Y = -5100;
const GAME_MAX_Y = 8400;
const SEA_COLORS: Record<MapStyle, string> = { day: "#3F8FD8", night: "#0B1830" };
const TILE = 256;
const IMAGE_W = 16384;
const IMAGE_H = 24576;

/** Game point → pixel of the zoom-z image (same CRS as the live map: z7 = full 16384 x 24576). */
function pixelAt(x: number, y: number, z: number) {
  const scale = 2 ** (z - 7);
  return { px: ((x - GAME_MIN_X) / (GAME_MAX_X - GAME_MIN_X)) * IMAGE_W * scale, py: ((GAME_MAX_Y - y) / (GAME_MAX_Y - GAME_MIN_Y)) * IMAGE_H * scale };
}

interface StaticMapProps {
  x: number;
  y: number;
  /** Box size in u; one tile pixel = one u. */
  width: number;
  height: number;
  /** Built-in tile zoom (0-5). */
  zoom?: number;
  style: MapStyle;
  /** Pin size in u. */
  pin?: number;
  /** Drawn centred on the point instead of the pin (a saved place's icon bubble). */
  marker?: ReactNode;
  className?: string;
}

/**
 * Picture of the map around a point from the built-in tiles (one to four
 * img tiles, no map library), with a pin in the middle. Missing tiles (pure sea
 * is not shipped) leave the sea colour showing.
 */
export default function StaticMap({ x, y, width, height, zoom = 5, style, pin = 30, marker, className }: StaticMapProps) {
  const [failed, setFailed] = useState<Set<string>>(() => new Set());
  const template = BUILTIN_TILE_TEMPLATE.replace("{style}", style);
  const { px, py } = pixelAt(x, y, zoom);
  const left = px - width / 2;
  const top = py - height / 2;
  const cols = Math.ceil((IMAGE_W * 2 ** (zoom - 7)) / TILE);
  const rows = Math.ceil((IMAGE_H * 2 ** (zoom - 7)) / TILE);

  const tiles: { key: string; url: string; x: number; y: number }[] = [];
  for (let tx = Math.floor(left / TILE); tx <= Math.floor((left + width - 1) / TILE); tx++) {
    for (let ty = Math.floor(top / TILE); ty <= Math.floor((top + height - 1) / TILE); ty++) {
      if (tx < 0 || ty < 0 || tx >= cols || ty >= rows) continue;
      if (SEA_TILES[style].has(`${zoom}/${tx}/${ty}`)) continue;
      const url = template.replace("{z}", String(zoom)).replace("{x}", String(tx)).replace("{y}", String(ty));
      tiles.push({ key: `${tx}:${ty}`, url, x: tx * TILE - left, y: ty * TILE - top });
    }
  }

  return (
    <div className={cn("relative overflow-hidden", className)} style={{ width: `calc(var(--u) * ${width})`, height: `calc(var(--u) * ${height})`, background: SEA_COLORS[style] }}>
      {tiles.map((tile) =>
        failed.has(tile.url) ? null : (
          <img
            key={tile.key}
            src={tile.url}
            alt=""
            draggable={false}
            onError={() => setFailed((f) => new Set(f).add(tile.url))}
            className="pointer-events-none absolute max-w-none select-none"
            // One extra unit hides the hairline seam between neighbours
            style={{ left: `calc(var(--u) * ${tile.x})`, top: `calc(var(--u) * ${tile.y})`, width: `calc(var(--u) * ${TILE + 1})`, height: `calc(var(--u) * ${TILE + 1})` }}
          />
        )
      )}
      {marker ? (
        <span className="pointer-events-none absolute left-1/2 top-1/2 flex items-center justify-center -translate-x-1/2 -translate-y-1/2">{marker}</span>
      ) : (
        <span className="pointer-events-none absolute left-1/2 top-1/2 flex items-center justify-center" style={{ width: `calc(var(--u) * ${pin})`, height: `calc(var(--u) * ${pin})`, transform: "translate(-50%, -92%)" }}>
          <MapPin className="size-full drop-shadow-[0_calc(var(--u)*2)_calc(var(--u)*3)_rgba(0,0,0,0.35)]" fill="#0089ff" color="#ffffff" strokeWidth={1.6} />
        </span>
      )}
    </div>
  );
}
