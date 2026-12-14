import { memo, type CSSProperties } from "react";
import { Minus } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import IconButton from "@/components/common/IconButton";
import { ClockSwitch } from "@/components/apps/clock/common/ClockControls";
import { clockParts, repeatText, useClockLocale } from "@/components/apps/clock/clockFormat";
import { openClockSheet } from "@/components/apps/clock/clockStore";
import { deleteAlarm, setAlarmEnabled } from "@/components/apps/clock/clockActions";
import type { ClockTheme } from "@/components/apps/clock/clockTheme";
import type { ClockAlarm } from "@/components/apps/clock/clockTypes";

interface AlarmCardProps {
  alarm: ClockAlarm;
  t: ClockTheme;
  editing: boolean;
  /** Epoch ms the alarm's snooze ends. */
  snoozeUntil?: number;
}

const EDIT_SHIFT = 40;

/** Alarm row: big time with its period, label and repeat under it, switch on the right; edit mode slides a remove button in. */
function AlarmCard({ alarm, t, editing, snoozeUntil }: AlarmCardProps) {
  const lang = useLang();
  const loc = useClockLocale();
  const { time, period } = clockParts(alarm.hour, alarm.minute, loc.hour12, lang);
  const repeat = repeatText(alarm.days, loc, lang);
  let detail = alarm.label ? `${alarm.label}, ${repeat}` : repeat;
  if (snoozeUntil) {
    const until = new Date(snoozeUntil);
    const at = clockParts(until.getHours(), until.getMinutes(), loc.hour12, lang);
    detail = lang("UI_CLOCK_SNOOZED_UNTIL", `${at.time}${at.period ? ` ${at.period}` : ""}`);
  }
  const main = alarm.enabled ? t.text : t.faint;

  return (
    <div className="relative mx-[calc(var(--u)*16)] h-[calc(var(--u)*82)] overflow-hidden rounded-[calc(var(--u)*12)]" style={{ background: t.card, boxShadow: t.cardShadow }}>
      <div
        className="absolute inset-0 transition-transform duration-300 ease-out"
        style={{ transform: editing ? `translateX(calc(var(--u) * ${EDIT_SHIFT}))` : "translateX(0)" }}
      >
        <button
          type="button"
          onClick={() => openClockSheet({ kind: "alarm", id: alarm.id })}
          aria-label={lang("UI_CLOCK_EDIT_ALARM")}
          className="flex size-full cursor-pointer flex-col items-start justify-center gap-[calc(var(--u)*4)] pr-[calc(var(--u)*72)] pl-[calc(var(--u)*12)] text-left transition-colors duration-150 hover:bg-[var(--card-hover)]"
          style={{ "--card-hover": t.cardHover } as CSSProperties}
        >
          <span className="flex items-center gap-[calc(var(--u)*8)] whitespace-nowrap" style={{ color: main }}>
            <span className="text-[calc(var(--u)*28)] leading-[calc(var(--u)*34)] font-light tabular-nums">{time}</span>
            {period && <span className="text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]">{period}</span>}
          </span>
          <span className="w-full truncate text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]" style={{ color: snoozeUntil ? t.accent : t.muted }}>
            {detail}
          </span>
        </button>
      </div>
      <div className="absolute top-[calc(var(--u)*29)] right-[calc(var(--u)*12)] transition-opacity duration-200" style={{ opacity: editing ? 0 : 1, pointerEvents: editing ? "none" : "auto" }}>
        <ClockSwitch on={alarm.enabled} onToggle={(on) => setAlarmEnabled(alarm.id, on)} label={lang(alarm.enabled ? "UI_CLOCK_TURN_OFF" : "UI_CLOCK_TURN_ON")} t={t} />
      </div>
      <div className="absolute inset-y-0 left-[calc(var(--u)*10)] z-10 flex items-center transition-opacity duration-200" style={{ opacity: editing ? 1 : 0, pointerEvents: editing ? "auto" : "none" }}>
        <IconButton label={lang("UI_CLOCK_DELETE_ALARM")} size={28} bg={t.danger} color="#ffffff" onClick={() => deleteAlarm(alarm.id)}>
          <Minus className="size-[calc(var(--u)*16)]" strokeWidth={3} />
        </IconButton>
      </div>
    </div>
  );
}

export default memo(AlarmCard);
