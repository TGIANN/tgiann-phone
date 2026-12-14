import { faFire } from "@fortawesome/free-solid-svg-icons";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import HealthPage, { type HealthRow } from "@/components/apps/health/HealthPage";
import { ActivityCard, BigValue, HealthCard, HeartCard, MiniBars } from "@/components/apps/health/HealthCards";
import { METRICS, SUMMARY_METRICS, type MetricId } from "@/components/apps/health/healthMetrics";
import type { HealthState } from "@/components/apps/health/useHealth";

const OPTIONAL: MetricId[] = ["cycle", "swim"];

/** Summary: today's daily goals, the live heart rate and every measured metric as a card. */
export default function SummaryScreen({ health, onActivity, onMetric }: { health: HealthState; onActivity: () => void; onMetric: (id: MetricId) => void }) {
  const lang = useLang();
  const t = useSettingsTheme();
  const { data, today, heartRate } = health;

  if (!data || !today) {
    return (
      <HealthPage
        title={lang("UI_HEALTH_SUMMARY")}
        rows={[
          {
            key: "state",
            node: health.failed ? (
              <button type="button" onClick={health.reload} className="w-full cursor-pointer py-[calc(var(--u)*60)] text-center text-[calc(var(--u)*15)]" style={{ color: t.muted }}>
                {lang("UI_HEALTH_FAILED")}
              </button>
            ) : (
              <div className="flex animate-pulse flex-col gap-[calc(var(--u)*14)]">
                {[150, 110, 96, 96].map((h, i) => (
                  <span key={i} className="block rounded-[calc(var(--u)*16)]" style={{ height: `calc(var(--u) * ${h})`, background: t.card }} />
                ))}
              </div>
            ),
          },
        ]}
      />
    );
  }

  const metricRows: HealthRow[] = SUMMARY_METRICS.filter((id) => !OPTIONAL.includes(id) || METRICS[id].value(today) > 0).map((id) => {
    const metric = METRICS[id];
    const shown = metric.format(metric.value(today));
    const hours = metric.hourly && today.hours ? today.hours.map(metric.hourly) : null;
    return {
      key: id,
      node: (
        <HealthCard icon={metric.icon} label={lang(metric.label)} color={metric.color} side={lang("UI_HEALTH_TODAY")} onPress={() => onMetric(id)}>
          <span className="flex items-end justify-between">
            <BigValue value={shown.value} unit={lang(shown.unit)} />
            {hours && <MiniBars values={hours} color={metric.color} />}
          </span>
        </HealthCard>
      ),
    };
  });

  return (
    <HealthPage
      title={lang("UI_HEALTH_SUMMARY")}
      rows={[
        { key: "activity", node: <ActivityCard today={today} goals={data.goals} onPress={onActivity} icon={faFire} /> },
        { key: "heart", node: <HeartCard heartRate={heartRate} today={today} onPress={() => onMetric("heart")} /> },
        ...metricRows,
        {
          key: "note",
          node: (
            <p className="px-[calc(var(--u)*6)] text-[calc(var(--u)*12)] leading-[calc(var(--u)*17)]" style={{ color: t.muted }}>
              {lang("UI_HEALTH_NOTE")}
            </p>
          ),
        },
      ]}
    />
  );
}
