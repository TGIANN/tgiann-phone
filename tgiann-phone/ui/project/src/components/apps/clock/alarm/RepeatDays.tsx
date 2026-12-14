import { useLang } from "@/hooks/useLang";
import Tooltip from "@/components/Tooltip";
import { dayOrder, repeatText, shortDay, useClockLocale } from "@/components/apps/clock/clockFormat";
import type { ClockTheme } from "@/components/apps/clock/clockTheme";

interface RepeatDaysProps {
  days: number;
  onChange: (days: number) => void;
  t: ClockTheme;
}

/** Seven weekday toggles in the locale's week order, with the repeat summary ("Weekdays") beside the title. */
export default function RepeatDays({ days, onChange, t }: RepeatDaysProps) {
  const lang = useLang();
  const loc = useClockLocale();

  return (
    <div className="flex flex-col gap-[calc(var(--u)*8)]">
      <div className="flex items-baseline justify-between">
        <span className="text-[calc(var(--u)*13)] font-medium" style={{ color: t.muted }}>
          {lang("UI_CLOCK_REPEAT")}
        </span>
        <span className="text-[calc(var(--u)*13)]" style={{ color: t.accent }}>
          {repeatText(days, loc, lang)}
        </span>
      </div>
      <div className="flex justify-between">
        {dayOrder(loc).map((day) => {
          const on = ((days >> day) & 1) === 1;
          const name = shortDay(day, loc);
          return (
            <Tooltip key={day} label={name} side="top" className="inline-flex">
              <button
                type="button"
                aria-pressed={on}
                aria-label={name}
                onClick={() => onChange(days ^ (1 << day))}
                className="flex size-[calc(var(--u)*40)] cursor-pointer items-center justify-center rounded-full text-[calc(var(--u)*12)] font-semibold transition duration-150 hover:opacity-80 active:scale-92"
                style={{ background: on ? t.accent : t.field, color: on ? "#ffffff" : t.text }}
              >
                {name.replace(".", "")}
              </button>
            </Tooltip>
          );
        })}
      </div>
    </div>
  );
}
