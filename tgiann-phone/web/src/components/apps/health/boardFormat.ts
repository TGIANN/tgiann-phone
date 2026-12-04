import type { BoardMetric } from "@/components/apps/health/healthApi";

/** A board value as text: steps, kcal or km. */
export function boardValue(metric: BoardMetric, value: number, lang: (key: string) => string) {
  if (metric === "walk") return `${(value / 1000).toFixed(1)} ${lang("UI_HEALTH_UNIT_KM")}`;
  return `${value.toLocaleString()} ${lang(metric === "kcal" ? "UI_HEALTH_UNIT_KCAL" : "UI_HEALTH_UNIT_STEPS")}`;
}
