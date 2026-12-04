import { useState } from "react";
import { faMinus, faPlus } from "@fortawesome/free-solid-svg-icons";
import { useLang } from "@/hooks/useLang";
import Sheet from "@/components/Sheet";
import Tooltip from "@/components/Tooltip";
import { FaIcon } from "@/components/ui/FaIcon";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { ACTIVITY_TINT, RING } from "@/components/apps/health/healthMetrics";
import type { HealthGoals } from "@/components/apps/health/healthApi";

const ROWS: { key: keyof HealthGoals; label: string; unit: string; color: string; step: number; min: number; max: number }[] = [
  { key: "move", label: "UI_HEALTH_MOVE", unit: "UI_HEALTH_UNIT_KCAL", color: RING.move, step: 10, min: 50, max: 3000 },
  { key: "exercise", label: "UI_HEALTH_EXERCISE", unit: "UI_HEALTH_UNIT_MIN", color: RING.exercise, step: 5, min: 5, max: 300 },
  { key: "stand", label: "UI_HEALTH_STAND", unit: "UI_HEALTH_UNIT_HR", color: RING.stand, step: 1, min: 1, max: 24 },
  { key: "steps", label: "UI_HEALTH_STEPS", unit: "UI_HEALTH_UNIT_STEPS", color: ACTIVITY_TINT, step: 500, min: 500, max: 100000 },
];

function Stepper({ label, color, onPress, icon }: { label: string; color: string; onPress: () => void; icon: typeof faPlus }) {
  return (
    <Tooltip label={label}>
      <button
        type="button"
        aria-label={label}
        onClick={onPress}
        className="flex size-[calc(var(--u)*38)] cursor-pointer items-center justify-center rounded-full text-white transition duration-150 hover:brightness-110 active:scale-90"
        style={{ background: color }}
      >
        <FaIcon icon={icon} className="size-[calc(var(--u)*14)]" />
      </button>
    </Tooltip>
  );
}

/** Change Goals: Move, Exercise, Stand and steps with minus / plus, saved on Save. */
export default function GoalsSheet({ open, goals, onSave, onClose }: { open: boolean; goals: HealthGoals; onSave: (goals: HealthGoals) => void; onClose: () => void }) {
  const lang = useLang();
  const t = useSettingsTheme();
  const [draft, setDraft] = useState(goals);
  // Every opening starts from the saved goals
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setDraft(goals);
  }
  const bump = (key: keyof HealthGoals, dir: 1 | -1) => {
    const row = ROWS.find((r) => r.key === key);
    if (!row) return;
    setDraft({ ...draft, [key]: Math.min(row.max, Math.max(row.min, draft[key] + row.step * dir)) });
  };

  return (
    <Sheet open={open} onClose={onClose} title={lang("UI_HEALTH_GOALS")} height={470}>
      <div className="flex flex-col gap-[calc(var(--u)*10)] px-[calc(var(--u)*16)] pt-[calc(var(--u)*64)]">
        {ROWS.map((row) => (
          <div key={row.key} className="flex items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*16)] px-[calc(var(--u)*14)] py-[calc(var(--u)*10)]" style={{ background: t.bg }}>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-[calc(var(--u)*13)] font-semibold" style={{ color: row.color }}>
                {lang(row.label)}
              </span>
              <span className="text-[calc(var(--u)*22)] font-bold tabular-nums" style={{ color: t.text }}>
                {draft[row.key].toLocaleString()} <span className="text-[calc(var(--u)*13)] font-semibold" style={{ color: t.muted }}>{lang(row.unit)}</span>
              </span>
            </span>
            <Stepper label={lang("UI_HEALTH_LESS")} color={row.color} icon={faMinus} onPress={() => bump(row.key, -1)} />
            <Stepper label={lang("UI_HEALTH_MORE")} color={row.color} icon={faPlus} onPress={() => bump(row.key, 1)} />
          </div>
        ))}
        <button
          type="button"
          onClick={() => onSave(draft)}
          className="mt-[calc(var(--u)*6)] h-[calc(var(--u)*50)] w-full cursor-pointer rounded-full text-[calc(var(--u)*16)] font-semibold text-white transition duration-150 hover:opacity-90 active:scale-98"
          style={{ background: "#0089ff" }}
        >
          {lang("UI_HEALTH_SAVE")}
        </button>
      </div>
    </Sheet>
  );
}
