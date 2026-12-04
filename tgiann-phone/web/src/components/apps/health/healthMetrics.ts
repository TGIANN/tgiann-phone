import { faBicycle, faFire, faHeart, faPersonRunning, faPersonSwimming, faPersonWalking, faStairs, faStopwatch } from "@fortawesome/free-solid-svg-icons";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import type { HealthDay, HealthHour } from "@/components/apps/health/healthApi";

/** Activity ring colors (Move, Exercise, Stand) and the category tints of health apps. */
export const RING = { move: "#fa114f", exercise: "#92e82a", stand: "#1eeaef" } as const;
export const ACTIVITY_TINT = "#ff6b2c";
export const HEART_TINT = "#ff2d55";

export type MetricId = "steps" | "walk" | "climb" | "kcal" | "exercise" | "cycle" | "swim" | "heart";

export interface MetricDef {
  id: MetricId;
  /** Lang key of the name. */
  label: string;
  icon: IconDefinition;
  color: string;
  /** Day total (or average for heart rate). */
  value: (day: HealthDay) => number;
  /** Today's value of one hour, when the hour bins carry it. */
  hourly?: (hour: HealthHour) => number;
  /** Shown as text: number plus a unit lang key. */
  format: (value: number) => { value: string; unit: string };
  /** "sum" = totals add up over a range, "avg" = the range shows the daily average. */
  agg: "sum" | "avg";
}

const int = (n: number) => Math.round(n).toLocaleString();
const km = (m: number) => ({ value: (m / 1000).toFixed(m >= 100000 ? 0 : 2), unit: "UI_HEALTH_UNIT_KM" });

export const METRICS: Record<MetricId, MetricDef> = {
  steps: { id: "steps", label: "UI_HEALTH_STEPS", icon: faPersonWalking, color: ACTIVITY_TINT, value: (d) => d.steps, hourly: (h) => h.s, format: (v) => ({ value: int(v), unit: "UI_HEALTH_UNIT_STEPS" }), agg: "sum" },
  walk: { id: "walk", label: "UI_HEALTH_WALK", icon: faPersonRunning, color: ACTIVITY_TINT, value: (d) => d.walk, format: km, agg: "sum" },
  climb: { id: "climb", label: "UI_HEALTH_FLOORS", icon: faStairs, color: ACTIVITY_TINT, value: (d) => Math.floor(d.climb / 3), format: (v) => ({ value: int(v), unit: "UI_HEALTH_UNIT_FLOORS" }), agg: "sum" },
  kcal: { id: "kcal", label: "UI_HEALTH_ENERGY", icon: faFire, color: RING.move, value: (d) => d.kcal, hourly: (h) => h.k, format: (v) => ({ value: int(v), unit: "UI_HEALTH_UNIT_KCAL" }), agg: "sum" },
  exercise: { id: "exercise", label: "UI_HEALTH_EXERCISE", icon: faStopwatch, color: RING.exercise, value: (d) => d.exercise, format: (v) => ({ value: int(v), unit: "UI_HEALTH_UNIT_MIN" }), agg: "sum" },
  cycle: { id: "cycle", label: "UI_HEALTH_CYCLING", icon: faBicycle, color: ACTIVITY_TINT, value: (d) => d.cycle, format: km, agg: "sum" },
  swim: { id: "swim", label: "UI_HEALTH_SWIMMING", icon: faPersonSwimming, color: ACTIVITY_TINT, value: (d) => d.swim, format: (v) => ({ value: int(v), unit: "UI_HEALTH_UNIT_M" }), agg: "sum" },
  heart: { id: "heart", label: "UI_HEALTH_HEART", icon: faHeart, color: HEART_TINT, value: (d) => d.hrAvg, hourly: (h) => (h.c ? Math.round(h.a / h.c) : 0), format: (v) => ({ value: int(v), unit: "UI_HEALTH_UNIT_BPM" }), agg: "avg" },
};

/** Summary order under the Activity card; cycling and swimming show only on days that have them. */
export const SUMMARY_METRICS: MetricId[] = ["steps", "walk", "climb", "kcal", "exercise", "cycle", "swim"];
