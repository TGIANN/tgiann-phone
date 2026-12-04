import { useLang } from "@/hooks/useLang";
import type { WidgetProps } from "@/lib/widgets";
import { cn } from "@/lib/utils";
import ActivityRings from "@/components/apps/health/ActivityRings";
import { RING } from "@/components/apps/health/healthMetrics";
import { useHealthGlance } from "@/components/apps/health/healthGlance";

const BG = "#000000";

/** daily goals like the Fitness widget: small = the rings and Move, medium adds Exercise and Stand. */
export default function ActivityWidget({ size, editing }: WidgetProps) {
  const lang = useLang();
  const glance = useHealthGlance();
  const goals = glance.goals ?? { move: 400, exercise: 30, stand: 12, steps: 10000 };
  const rings = <ActivityRings move={glance.kcal / goals.move} exercise={glance.exercise / goals.exercise} stand={glance.stand / goals.stand} size={size === "small" ? 108 : 120} width={size === "small" ? 15 : 16} />;
  const stat = (label: string, color: string, value: number, goal: number, unit: string) => (
    <span className="flex flex-col">
      <span className="text-[calc(var(--u)*12)] leading-none font-semibold" style={{ color }}>
        {label}
      </span>
      <span className="text-[calc(var(--u)*17)] leading-[calc(var(--u)*21)] font-bold tabular-nums" style={{ color }}>
        {value}/{goal}
        <span className="pl-[calc(var(--u)*2)] text-[calc(var(--u)*11)]">{unit}</span>
      </span>
    </span>
  );

  if (size === "small")
    return (
      <div className={cn("flex size-full flex-col items-center justify-center gap-[calc(var(--u)*6)] select-none", editing && "pointer-events-none")} style={{ background: BG }}>
        {rings}
        <span className="text-[calc(var(--u)*13)] font-bold tabular-nums" style={{ color: RING.move }}>
          {glance.kcal}/{goals.move} {lang("UI_HEALTH_UNIT_KCAL")}
        </span>
      </div>
    );
  return (
    <div className={cn("flex size-full items-center gap-[calc(var(--u)*18)] px-[calc(var(--u)*18)] select-none", editing && "pointer-events-none")} style={{ background: BG }}>
      {rings}
      <span className="flex flex-col gap-[calc(var(--u)*6)]">
        {stat(lang("UI_HEALTH_MOVE"), RING.move, glance.kcal, goals.move, lang("UI_HEALTH_UNIT_KCAL"))}
        {stat(lang("UI_HEALTH_EXERCISE"), RING.exercise, glance.exercise, goals.exercise, lang("UI_HEALTH_UNIT_MIN"))}
        {stat(lang("UI_HEALTH_STAND"), RING.stand, glance.stand, goals.stand, lang("UI_HEALTH_UNIT_HR"))}
      </span>
    </div>
  );
}
