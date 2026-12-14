import type { HealthData, HealthDay } from "@/components/apps/health/healthApi";
import type { MetricDef } from "@/components/apps/health/healthMetrics";
import type { ChartPoint } from "@/components/apps/health/HealthChart";

export type HealthRange = "D" | "W" | "M";

const RANGE_DAYS: Record<Exclude<HealthRange, "D">, number> = { W: 7, M: 30 };

const parseDay = (day: string) => {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d);
};

/** Days of the range ending today, oldest first; days with no row count as empty. */
export function rangeDays(data: HealthData, today: HealthDay, range: Exclude<HealthRange, "D">): HealthDay[] {
  const count = RANGE_DAYS[range];
  const byDay = new Map(data.history.map((d) => [d.day, d]));
  const base = parseDay(today.day);
  return Array.from({ length: count }, (_, i) => {
    if (i === count - 1) return today;
    const date = new Date(base);
    date.setDate(base.getDate() - (count - 1 - i));
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    return byDay.get(key) ?? { day: key, steps: 0, walk: 0, cycle: 0, swim: 0, climb: 0, kcal: 0, exercise: 0, standHours: 0, hrMin: 0, hrMax: 0, hrAvg: 0, hrRest: 0 };
  });
}

/** Chart bars of a metric over a range: today's hours, or the days of the week / month. */
export function chartPoints(metric: MetricDef, range: HealthRange, data: HealthData, today: HealthDay, locale: string, unit: (v: number) => string): ChartPoint[] {
  const heart = metric.id === "heart";
  if (range === "D") {
    return (today.hours ?? []).map((h, i) => {
      const value = heart ? h.x : (metric.hourly?.(h) ?? 0);
      return {
        key: `h${i}`,
        label: String(i).padStart(2, "0"),
        value,
        low: heart ? h.n : undefined,
        text: heart ? (h.c ? `${h.n}-${h.x} ${unit(0)}` : "-") : `${metric.format(value).value} ${unit(value)}`,
      };
    });
  }
  const fmt = new Intl.DateTimeFormat(locale, range === "W" ? { weekday: "short" } : { day: "numeric" });
  return rangeDays(data, today, range).map((d) => {
    const value = heart ? d.hrMax : metric.value(d);
    return {
      key: d.day,
      label: fmt.format(parseDay(d.day)),
      value,
      low: heart ? d.hrMin : undefined,
      text: heart ? (d.hrMax ? `${d.hrMin}-${d.hrMax} ${unit(0)}` : "-") : `${metric.format(value).value} ${unit(value)}`,
    };
  });
}

/** Headline of a range: today's total, or the daily average over the days that have data (heart rate: the range). */
export function rangeSummary(metric: MetricDef, range: HealthRange, data: HealthData, today: HealthDay): { value: number; low?: number } {
  const days = range === "D" ? [today] : rangeDays(data, today, range);
  if (metric.id === "heart") {
    const withData = days.filter((d) => d.hrMax > 0);
    if (!withData.length) return { value: 0 };
    return { low: Math.min(...withData.map((d) => d.hrMin)), value: Math.max(...withData.map((d) => d.hrMax)) };
  }
  if (range === "D") return { value: metric.value(today) };
  const active = days.filter((d) => metric.value(d) > 0);
  return { value: active.length ? active.reduce((t, d) => t + metric.value(d), 0) / active.length : 0 };
}
