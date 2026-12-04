type Lang = (key: string, ...args: (string | number)[]) => string;

/** "720 m" under 1 km, "1.4 km" / "12 km" above. */
export function formatDistance(metres: number, lang: Lang): string {
  if (!Number.isFinite(metres)) return "";
  if (metres < 1000) return lang("UI_MAPS_UNIT_M", Math.max(0, Math.round(metres / 10) * 10));
  const km = metres / 1000;
  return lang("UI_MAPS_UNIT_KM", km < 10 ? km.toFixed(1) : Math.round(km));
}

/** "< 1 min", "12 min", "2 hr 30 min". */
export function formatDuration(seconds: number, lang: Lang): string {
  if (!Number.isFinite(seconds)) return "";
  const minutes = Math.round(seconds / 60);
  if (minutes < 1) return lang("UI_MAPS_LESS_MIN");
  if (minutes < 60) return lang("UI_MAPS_MIN", minutes);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? lang("UI_MAPS_HR", hours) : lang("UI_MAPS_HR_MIN", hours, rest);
}

/** "x, y" with one decimal, the copy-coordinates text. */
export const formatCoords = (x: number, y: number) => `${x.toFixed(1)}, ${y.toFixed(1)}`;
