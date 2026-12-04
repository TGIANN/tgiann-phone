import type { GarageTheme } from "@/components/apps/garage/garageTheme";
import type { PhoneVehicle, VehicleLabel } from "@/components/apps/garage/garageTypes";

type Lang = (key: string, ...args: (string | number)[]) => string;

const titleCase = (text: string) => text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();

/** Model name without the nickname: server label, else the client-resolved one, else the spawn name. */
export function modelLabel(v: PhoneVehicle, labels: Record<number, VehicleLabel>): string {
  return v.label || labels[v.hash]?.label || titleCase(v.model);
}

export function displayName(v: PhoneVehicle, labels: Record<number, VehicleLabel>): string {
  return v.nickname || modelLabel(v, labels);
}

/** "Pegassi Zentorno" under a nickname, "Pegassi · Super" otherwise. */
export function subtitle(v: PhoneVehicle, labels: Record<number, VehicleLabel>): string {
  const brand = v.brand || labels[v.hash]?.brand;
  const cls = v.class || labels[v.hash]?.class;
  if (v.nickname) return [brand, modelLabel(v, labels)].filter(Boolean).join(" ");
  return [brand, cls].filter(Boolean).join(" · ");
}

export function vehicleClass(v: PhoneVehicle, labels: Record<number, VehicleLabel>): string | undefined {
  return v.class || labels[v.hash]?.class;
}

export function imageUrlOf(template: string, model: string): string {
  return template.replace("%s", model);
}

const rgb = (c: number[] | undefined) => (c && c.length >= 3 ? c.slice(0, 3).map((n) => Math.max(0, Math.min(255, Math.round(n)))) : null);

/** Hero / card stage: a soft light pooled behind the car, tinted by its paint. Near-black paint gets a neutral homeSearch so the car still reads. */
export function stageGlow(v: PhoneVehicle, t: GarageTheme, strength = 1): string {
  const c = rgb(v.colors?.primary);
  const lum = c ? (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255 : 0;
  if (!c || lum < 0.1) return t.dark ? `rgba(200,210,230,${0.2 * strength})` : `rgba(255,255,255,${0.9 * strength})`;
  return `rgba(${c[0]},${c[1]},${c[2]},${(t.dark ? 0.42 : 0.3) * strength})`;
}

/** Unknown error codes fall back to the generic message. */
export function errorText(code: string | undefined, dict: Record<string, string>): string {
  const key = `UI_GARAGE_ERR_${(code ?? "failed").toUpperCase()}`;
  return dict[key] ?? dict.UI_GARAGE_ERR_FAILED ?? key;
}

/** "42 min" / "3 hr 10 min" / "2 d" until an epoch ms. */
export function timeLeft(until: number, lang: Lang): string {
  const minutes = Math.max(1, Math.ceil((until - Date.now()) / 60_000));
  if (minutes < 60) return lang("UI_GARAGE_MINUTES", minutes);
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return minutes % 60 ? lang("UI_GARAGE_HOURS_MINUTES", hours, minutes % 60) : lang("UI_GARAGE_HOURS", hours);
  return lang("UI_GARAGE_DAYS", Math.ceil(hours / 24));
}

/** "4:05" countdown text. */
export function clockLeft(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function formatKm(km: number): string {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(km);
}
