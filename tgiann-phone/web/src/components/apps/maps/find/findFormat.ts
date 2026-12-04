import type { MapPoint } from "@/types/maps";

type Lang = (key: string, ...args: (string | number)[]) => string;

export const distanceBetween = (a: MapPoint, b: MapPoint) => Math.hypot(a.x - b.x, a.y - b.y);

/** "Now", "5 min ago", "3 h ago", "2 d ago". */
export function timeAgo(time: number, lang: Lang, now = Date.now()): string {
  const min = Math.floor((now - time) / 60000);
  if (min < 1) return lang("UI_MAPS_NOW");
  if (min < 60) return lang("UI_MAPS_MIN_AGO", min);
  const hours = Math.floor(min / 60);
  if (hours < 24) return lang("UI_MAPS_HOURS_AGO", hours);
  return lang("UI_MAPS_DAYS_AGO", Math.floor(hours / 24));
}

const clock = (time: number) => {
  const d = new Date(time);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

/** How long a share still runs: "Indefinitely", "Until 23:59", "40 min left". */
export function expiryLabel(expiresAt: number | null | undefined, lang: Lang, now = Date.now()): string {
  if (expiresAt == null) return lang("UI_MAPS_DUR_FOREVER");
  const min = Math.max(1, Math.ceil((expiresAt - now) / 60000));
  if (min <= 60) return lang("UI_MAPS_MIN_LEFT", min);
  return lang("UI_MAPS_UNTIL", clock(expiresAt));
}

/** Nearest postal code of a point (linear scan, a few thousand rows). */
export function nearestPostal(postals: [string, number, number][], point: MapPoint): string | null {
  let best: string | null = null;
  let bestD = Infinity;
  for (const [code, x, y] of postals) {
    const d = (x - point.x) ** 2 + (y - point.y) ** 2;
    if (d < bestD) {
      bestD = d;
      best = code;
    }
  }
  return best;
}
