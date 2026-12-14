import { useState } from "react";
import { useLang } from "@/hooks/useLang";
import { useAnim } from "@/lib/anim";
import Segmented from "@/components/common/Segmented";
import { useGalleryTheme } from "@/components/home/widgetGallery/galleryTheme";
import { useCalendarLocale } from "@/components/home/widgets/calendarModel";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import HealthPage from "@/components/apps/health/HealthPage";
import HealthChart from "@/components/apps/health/HealthChart";
import { METRICS, type MetricId } from "@/components/apps/health/healthMetrics";
import { chartPoints, rangeSummary, type HealthRange } from "@/components/apps/health/healthCharts";
import type { HealthState } from "@/components/apps/health/useHealth";

const GOAL_OF: Partial<Record<MetricId, "steps" | "move" | "exercise">> = { steps: "steps", kcal: "move", exercise: "exercise" };

/** One metric over today (hours), the week or the month: the headline (total, daily average or heart rate range),
 *  the chart with the goal line and what it measures. */
export default function MetricDetail({ id, health, onBack }: { id: MetricId; health: HealthState; onBack: () => void }) {
  const lang = useLang();
  const anim = useAnim();
  const t = useSettingsTheme();
  const gallery = useGalleryTheme();
  const { locale } = useCalendarLocale();
  const metric = METRICS[id];
  const ranges: HealthRange[] = metric.hourly ? ["D", "W", "M"] : ["W", "M"];
  const [range, setRange] = useState<HealthRange>(ranges[0]);
  const { data, today } = health;
  if (!data || !today) return <HealthPage title={lang(metric.label)} rows={[]} onBack={onBack} />;

  const unit = (v: number) => lang(metric.format(v).unit);
  const points = chartPoints(metric, range, data, today, locale, unit);
  const summary = rangeSummary(metric, range, data, today);
  const heart = id === "heart";
  const goalKey = GOAL_OF[id];
  const goal = goalKey && range !== "D" ? data.goals[goalKey] : undefined;
  const headline = heart ? (summary.value ? `${summary.low ?? 0}-${summary.value}` : "--") : metric.format(summary.value).value;
  const caption = heart ? "UI_HEALTH_RANGE" : range === "D" ? "UI_HEALTH_TOTAL" : "UI_HEALTH_AVERAGE";

  return (
    <HealthPage
      title={lang(metric.label)}
      onBack={onBack}
      rows={[
        {
          key: "range",
          node: (
            <Segmented<HealthRange>
              value={range}
              options={ranges.map((r) => ({ value: r, label: lang(`UI_HEALTH_RANGE_${r}`) }))}
              onChange={setRange}
              theme={gallery.segmented}
              size="sm"
              transition={anim.homeCustomize.thumb}
            />
          ),
        },
        {
          key: "chart",
          node: (
            <div className="flex flex-col gap-[calc(var(--u)*6)] rounded-[calc(var(--u)*16)] p-[calc(var(--u)*14)]" style={{ background: t.card }}>
              <span className="text-[calc(var(--u)*12)] font-semibold tracking-[0.04em] uppercase" style={{ color: t.muted }}>
                {lang(caption)}
              </span>
              <span className="flex items-baseline gap-[calc(var(--u)*5)]">
                <span className="text-[calc(var(--u)*32)] leading-none font-bold tabular-nums" style={{ color: t.text }}>
                  {headline}
                </span>
                <span className="text-[calc(var(--u)*15)] font-semibold" style={{ color: t.muted }}>
                  {unit(summary.value)}
                </span>
              </span>
              <HealthChart key={range} points={points} color={metric.color} goal={goal} />
            </div>
          ),
        },
        ...(heart
          ? [
              {
                key: "rest",
                node: (
                  <div className="flex justify-between rounded-[calc(var(--u)*16)] p-[calc(var(--u)*14)]" style={{ background: t.card }}>
                    {[
                      ["UI_HEALTH_RESTING", today.hrRest],
                      ["UI_HEALTH_AVG", today.hrAvg],
                      ["UI_HEALTH_NOW", health.heartRate],
                    ].map(([key, value]) => (
                      <span key={key} className="flex flex-col">
                        <span className="text-[calc(var(--u)*12)] font-semibold" style={{ color: t.muted }}>
                          {lang(String(key))}
                        </span>
                        <span className="text-[calc(var(--u)*22)] font-bold tabular-nums" style={{ color: metric.color }}>
                          {Number(value) > 0 ? value : "--"}
                        </span>
                      </span>
                    ))}
                  </div>
                ),
              },
            ]
          : []),
        {
          key: "about",
          node: (
            <div className="flex flex-col gap-[calc(var(--u)*6)] rounded-[calc(var(--u)*16)] p-[calc(var(--u)*14)]" style={{ background: t.card }}>
              <span className="text-[calc(var(--u)*15)] font-semibold" style={{ color: t.text }}>
                {lang("UI_HEALTH_ABOUT")}
              </span>
              <span className="text-[calc(var(--u)*13)] leading-[calc(var(--u)*19)]" style={{ color: t.muted }}>
                {lang(`UI_HEALTH_ABOUT_${id.toUpperCase()}`)}
              </span>
            </div>
          ),
        },
      ]}
    />
  );
}
