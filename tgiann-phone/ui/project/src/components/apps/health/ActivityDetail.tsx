import { useState } from "react";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import HealthPage from "@/components/apps/health/HealthPage";
import HealthChart from "@/components/apps/health/HealthChart";
import ActivityRings from "@/components/apps/health/ActivityRings";
import GoalsSheet from "@/components/apps/health/GoalsSheet";
import { RING } from "@/components/apps/health/healthMetrics";
import { standCount } from "@/components/apps/health/healthApi";
import type { HealthState } from "@/components/apps/health/useHealth";

const hourLabel = (i: number) => String(i).padStart(2, "0");

/** Activity today: big rings, then Move per hour, Exercise and the hours stood, and Change Goals. */
export default function ActivityDetail({ health, onBack }: { health: HealthState; onBack: () => void }) {
  const lang = useLang();
  const t = useSettingsTheme();
  const [goalsOpen, setGoalsOpen] = useState(false);
  const { data, today } = health;
  if (!data || !today) return <HealthPage title={lang("UI_HEALTH_ACTIVITY")} rows={[]} onBack={onBack} />;

  const goals = data.goals;
  const stood = standCount(today.standHours);
  const hours = today.hours ?? [];
  const kcal = lang("UI_HEALTH_UNIT_KCAL");
  const section = (key: string, label: string, color: string, value: string, chart: React.ReactNode) => ({
    key,
    node: (
      <div className="flex flex-col gap-[calc(var(--u)*4)] rounded-[calc(var(--u)*16)] p-[calc(var(--u)*14)]" style={{ background: t.card }}>
        <span className="text-[calc(var(--u)*15)] font-semibold" style={{ color }}>
          {label}
        </span>
        <span className="text-[calc(var(--u)*26)] leading-none font-bold tabular-nums" style={{ color }}>
          {value}
        </span>
        {chart}
      </div>
    ),
  });

  return (
    <>
      <HealthPage
        title={lang("UI_HEALTH_ACTIVITY")}
        onBack={onBack}
        rows={[
          {
            key: "rings",
            node: (
              <div className="flex justify-center py-[calc(var(--u)*6)]">
                <ActivityRings move={today.kcal / goals.move} exercise={today.exercise / goals.exercise} stand={stood / goals.stand} size={230} width={30} />
              </div>
            ),
          },
          section(
            "move",
            lang("UI_HEALTH_MOVE"),
            RING.move,
            `${today.kcal}/${goals.move} ${kcal}`,
            <HealthChart points={hours.map((h, i) => ({ key: `m${i}`, label: hourLabel(i), value: h.k, text: `${Math.round(h.k)} ${kcal}` }))} color={RING.move} />,
          ),
          section("exercise", lang("UI_HEALTH_EXERCISE"), RING.exercise, `${today.exercise}/${goals.exercise} ${lang("UI_HEALTH_UNIT_MIN")}`, null),
          section(
            "stand",
            lang("UI_HEALTH_STAND"),
            RING.stand,
            `${stood}/${goals.stand} ${lang("UI_HEALTH_UNIT_HR")}`,
            <HealthChart
              points={Array.from({ length: 24 }, (_, i) => {
                const did = ((today.standHours >> i) & 1) === 1;
                return { key: `s${i}`, label: hourLabel(i), value: did ? 1 : 0, text: lang(did ? "UI_HEALTH_STOOD" : "UI_HEALTH_NOT_STOOD") };
              })}
              color={RING.stand}
            />,
          ),
          {
            key: "goals",
            node: (
              <button
                type="button"
                onClick={() => setGoalsOpen(true)}
                className="h-[calc(var(--u)*50)] w-full cursor-pointer rounded-[calc(var(--u)*16)] text-[calc(var(--u)*16)] font-semibold transition duration-150 hover:brightness-[1.04] active:scale-[0.985]"
                style={{ background: t.card, color: RING.move }}
              >
                {lang("UI_HEALTH_GOALS")}
              </button>
            ),
          },
        ]}
      />
      <GoalsSheet
        open={goalsOpen}
        goals={goals}
        onClose={() => setGoalsOpen(false)}
        onSave={(next) => {
          setGoalsOpen(false);
          void health.saveGoals(next);
        }}
      />
    </>
  );
}
