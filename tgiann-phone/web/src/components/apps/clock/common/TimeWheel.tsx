import Segmented from "@/components/common/Segmented";
import { useLang } from "@/hooks/useLang";
import WheelColumn from "@/components/apps/clock/common/WheelColumn";
import { pad2, useClockLocale } from "@/components/apps/clock/clockFormat";
import type { ClockTheme } from "@/components/apps/clock/clockTheme";

interface TimeWheelProps {
  hour: number;
  minute: number;
  onChange: (hour: number, minute: number) => void;
  t: ClockTheme;
}

const COLUMN = "w-[calc(var(--u)*92)]";

/** Alarm time: hour and minute columns, AM / PM beside them on 12-hour locales. */
export default function TimeWheel({ hour, minute, onChange, t }: TimeWheelProps) {
  const lang = useLang();
  const { hour12 } = useClockLocale();
  const pm = hour >= 12;

  return (
    <div className="flex items-center justify-center gap-[calc(var(--u)*8)]">
      {hour12 ? (
        <WheelColumn
          count={12}
          value={hour % 12}
          onChange={(v) => onChange(v + (pm ? 12 : 0), minute)}
          format={(v) => pad2(v || 12)}
          label={lang("UI_CLOCK_HOURS")}
          color={t.text}
          rowH={54}
          size={46}
          className={COLUMN}
        />
      ) : (
        <WheelColumn count={24} value={hour} onChange={(v) => onChange(v, minute)} label={lang("UI_CLOCK_HOURS")} color={t.text} rowH={54} size={46} className={COLUMN} />
      )}
      <span className="font-light text-[calc(var(--u)*34)]" style={{ color: t.text }}>
        :
      </span>
      <WheelColumn count={60} value={minute} onChange={(v) => onChange(hour, v)} label={lang("UI_CLOCK_MINUTES")} color={t.text} rowH={54} size={46} className={COLUMN} />
      {hour12 && (
        <Segmented
          value={pm ? "pm" : "am"}
          options={[
            { value: "am", label: lang("UI_CLOCK_AM") },
            { value: "pm", label: lang("UI_CLOCK_PM") },
          ]}
          onChange={(v) => onChange((hour % 12) + (v === "pm" ? 12 : 0), minute)}
          theme={{ track: t.field, thumb: t.accent, text: t.muted, activeText: "#ffffff" }}
          size="sm"
          className="ml-[calc(var(--u)*6)] w-[calc(var(--u)*88)]"
        />
      )}
    </div>
  );
}
