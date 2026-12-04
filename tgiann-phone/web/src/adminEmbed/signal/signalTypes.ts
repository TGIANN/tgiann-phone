/** Records of tgiann-phone's signalTowers / signalZones files (shared/admin/signal.lua); id = the record key. */
export interface SignalTower {
  id: string;
  label: string;
  customLabel?: boolean;
  x: number;
  y: number;
  z: number;
  fullRange: number;
  maxRange: number;
}

export interface SignalZone {
  id: string;
  label: string;
  customLabel?: boolean;
  type: "sphere" | "mlo";
  x: number;
  y: number;
  z: number;
  radius?: number;
  penalty: number;
}

export type SignalKind = "tower" | "zone";
export type SignalSelection = { kind: SignalKind; id: string } | null;
export type SignalTool = "select" | "tower" | "zone";
export type SignalHereAction = "tower" | "sphere" | "mlo";
export type SignalMapAction = "tower" | "zone" | "teleport";

/** Answer of the "status" op (client/signal.lua). */
export interface SignalStatus {
  x: number;
  y: number;
  bars: number;
  active: boolean;
  preview: boolean;
  tileUrl?: string;
  maxNativeZoom: number;
  /** only on the first status (asked with texts: true) */
  texts: Record<string, string>;
}

/** Bars of each ring from the inside out, with their map colour (client/signal.lua BAR_COLORS). */
export const SIGNAL_RINGS = [
  { bars: 4, color: "#36ff9f" },
  { bars: 3, color: "#ffdc3c" },
  { bars: 2, color: "#ff9628" },
  { bars: 1, color: "#e52323" },
] as const;

export const DEAD_ZONE_COLOR = "#e52323";

/** Surfaces of tgiann-core's admin panel, so the page reads as part of it. */
export const ADMIN = {
  side: "#141414",
  card: "#181818",
  inset: "rgba(0,0,0,0.25)",
  control: "#222222",
  controlHover: "#333333",
  menu: "#1b1b1b",
  border: "rgba(255,255,255,0.06)",
  green: "#36ff9f",
  green15: "rgba(54,255,159,0.15)",
  red: "#e52323",
  red15: "rgba(229,35,35,0.15)",
  text80: "rgba(255,255,255,0.8)",
  text50: "rgba(255,255,255,0.5)",
};

/** Radius where the bars drop below `bars`: full range for 4, then equal steps up to the max range. */
export function ringRadius(tower: Pick<SignalTower, "fullRange" | "maxRange">, bars: number): number {
  return tower.fullRange + ((tower.maxRange - tower.fullRange) * (4 - bars)) / 3;
}

/** "350 m" / "1.2 km" */
export function formatDistance(meters: number): string {
  return meters < 1000 ? `${Math.round(meters)} m` : `${(meters / 1000).toFixed(1)} km`;
}

/** Records of a file as a list sorted by label. */
export function listOf<T extends { id: string; label: string }>(records: Record<string, Record<string, unknown>> | undefined): T[] {
  return Object.entries(records ?? {})
    // label is optional in the schema (an imported record may lack it)
    .map(([id, record]) => ({ ...record, id, label: typeof record.label === "string" ? record.label : "" }) as unknown as T)
    .sort((a, b) => a.label.localeCompare(b.label));
}
