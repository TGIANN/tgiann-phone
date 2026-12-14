import { faHeart, faPersonWalking } from "@fortawesome/free-solid-svg-icons";
import { useLang } from "@/hooks/useLang";
import { FaIcon } from "@/components/ui/FaIcon";
import ActivityRings from "@/components/apps/health/ActivityRings";
import { useHealthGlance, useHealthGlanceWithHeart } from "@/components/apps/health/healthGlance";
import { CircleShell, InlineShell, RectShell } from "@/components/lock/widgets/LockWidgetShell";
import { GaugeDial } from "@/components/lock/widgets/WidgetDials";
import type { LockWidgetProps } from "@/components/lock/widgets/lockWidgetTypes";

const DEFAULT_GOALS = { move: 400, exercise: 30, stand: 12, steps: 10000 };
const short = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}K` : String(n));

/** daily goals in the clock's color tones: the rings themselves on the circle, the three values on the rectangle. */
export function ActivityLockWidget({ size }: LockWidgetProps) {
  const lang = useLang();
  const g = useHealthGlance();
  const goals = g.goals ?? DEFAULT_GOALS;
  if (size === "inline") return <InlineShell icon={null} text={`${g.kcal} ${lang("UI_HEALTH_UNIT_KCAL")} · ${g.exercise} ${lang("UI_HEALTH_UNIT_MIN")} · ${g.stand} ${lang("UI_HEALTH_UNIT_HR")}`} />;
  if (size === "circle")
    return (
      <span className="flex size-full items-center justify-center">
        <ActivityRings move={g.kcal / goals.move} exercise={g.exercise / goals.exercise} stand={g.stand / goals.stand} size={60} width={9} />
      </span>
    );
  return (
    <RectShell
      icon={<ActivityRings move={g.kcal / goals.move} exercise={g.exercise / goals.exercise} stand={g.stand / goals.stand} size={15} width={3} />}
      title={lang("UI_HEALTH_ACTIVITY")}
      value={`${g.kcal}/${goals.move} ${lang("UI_HEALTH_UNIT_KCAL")}`}
      sub={`${g.exercise}/${goals.exercise} ${lang("UI_HEALTH_UNIT_MIN")} · ${g.stand}/${goals.stand} ${lang("UI_HEALTH_UNIT_HR")}`}
    />
  );
}

/** Steps against the daily goal: a gauge on the circle. */
export function StepsLockWidget({ size }: LockWidgetProps) {
  const lang = useLang();
  const g = useHealthGlance();
  const goal = (g.goals ?? DEFAULT_GOALS).steps;
  if (size === "inline") return <InlineShell icon={<FaIcon icon={faPersonWalking} className="size-[calc(var(--u)*15)]" />} text={`${g.steps.toLocaleString()} ${lang("UI_HEALTH_UNIT_STEPS")}`} />;
  if (size === "circle") return <GaugeDial value={g.steps / goal} center={short(g.steps)} low="0" high={short(goal)} />;
  return (
    <RectShell
      icon={<FaIcon icon={faPersonWalking} className="size-[calc(var(--u)*13)]" />}
      title={lang("UI_HEALTH_STEPS")}
      value={g.steps.toLocaleString()}
      sub={`${Math.min(100, Math.round((g.steps / goal) * 100))}% · ${short(goal)}`}
    />
  );
}

/** The heart rate right now, with today's resting rate on the rectangle. */
export function HeartLockWidget({ size }: LockWidgetProps) {
  const lang = useLang();
  const g = useHealthGlanceWithHeart();
  const bpm = g.heartRate > 0 ? String(g.heartRate) : "--";
  if (size === "inline") return <InlineShell icon={<FaIcon icon={faHeart} className="size-[calc(var(--u)*14)]" />} text={`${bpm} ${lang("UI_HEALTH_UNIT_BPM")}`} />;
  if (size === "circle") return <CircleShell top={<FaIcon icon={faHeart} className="size-[calc(var(--u)*13)]" />} value={bpm} />;
  return (
    <RectShell
      icon={<FaIcon icon={faHeart} className="size-[calc(var(--u)*13)]" />}
      title={lang("UI_HEALTH_HEART")}
      value={`${bpm} ${lang("UI_HEALTH_UNIT_BPM")}`}
      sub={g.hrRest > 0 ? `${lang("UI_HEALTH_RESTING")} ${g.hrRest}` : undefined}
    />
  );
}
