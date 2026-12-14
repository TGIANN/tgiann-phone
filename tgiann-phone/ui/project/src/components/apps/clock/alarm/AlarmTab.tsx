import { useMemo } from "react";
import { AlarmClock, Plus } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import VirtualList from "@/components/VirtualList";
import EmptyState from "@/components/common/EmptyState";
import { useNowMinute } from "@/components/home/widgets/calendarModel";
import { Fab, LIST_END_PAD } from "@/components/apps/clock/common/ClockControls";
import { durationText, nextAlarmAt } from "@/components/apps/clock/clockFormat";
import { openClockSheet, useClockStore } from "@/components/apps/clock/clockStore";
import AlarmCard from "@/components/apps/clock/alarm/AlarmCard";
import type { ClockTheme } from "@/components/apps/clock/clockTheme";
import type { ClockAlarm } from "@/components/apps/clock/clockTypes";

/** Alarms sorted by time of day, "Ring in ..." for the soonest one on top, + to add. */
export default function AlarmTab({ t }: { t: ClockTheme }) {
  const lang = useLang();
  const now = useNowMinute();
  const alarms = useClockStore((s) => s.alarms);
  const snoozes = useClockStore((s) => s.snoozes);
  const editing = useClockStore((s) => s.editing);
  const max = useClockStore((s) => s.config.maxAlarms);

  const sorted = useMemo(() => [...alarms].sort((a, b) => a.hour * 60 + a.minute - (b.hour * 60 + b.minute)), [alarms]);

  const next = useMemo(() => {
    let soonest = Infinity;
    for (const alarm of alarms) {
      if (!alarm.enabled) continue;
      soonest = Math.min(soonest, nextAlarmAt(alarm, now), snoozes[alarm.id] ?? Infinity);
    }
    return soonest;
  }, [alarms, snoozes, now]);

  const subtitle = next === Infinity ? lang("UI_CLOCK_NO_ALARMS_ON") : lang("UI_CLOCK_RING_IN", durationText(next - now, lang));
  const full = alarms.length >= max;

  return (
    <>
      <div className="absolute top-[calc(var(--u)*100)] right-[calc(var(--u)*76)] left-[calc(var(--u)*22)]">
        <p className="text-[calc(var(--u)*18)] leading-[calc(var(--u)*24)] font-semibold" style={{ color: t.text }}>
          {lang("UI_CLOCK_TAB_ALARM")}
        </p>
        <p className="truncate text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] font-light" style={{ color: t.faint }}>
          {subtitle}
        </p>
      </div>
      <VirtualList<ClockAlarm>
        items={sorted}
        estimateSize={82}
        gap={12}
        paddingEnd={LIST_END_PAD}
        getItemKey={(a) => a.id}
        renderItem={(a) => <AlarmCard alarm={a} t={t} editing={editing} snoozeUntil={snoozes[a.id]} />}
        empty={<EmptyState icon={AlarmClock} theme={{ chip: t.card, text: t.text, muted: t.muted }} title={lang("UI_CLOCK_EMPTY_ALARMS")} desc={lang("UI_CLOCK_EMPTY_ALARMS_HINT")} className="pt-[calc(var(--u)*80)]" />}
        className="absolute inset-x-0 top-[calc(var(--u)*164)] bottom-[calc(var(--u)*84)]"
      />
      <Fab label={lang(full ? "UI_CLOCK_ALARM_LIMIT" : "UI_CLOCK_MENU_ADD_ALARM")} onPress={() => openClockSheet({ kind: "alarm", id: null })} t={t} disabled={full}>
        <Plus className="size-[calc(var(--u)*32)]" strokeWidth={2.4} />
      </Fab>
    </>
  );
}
