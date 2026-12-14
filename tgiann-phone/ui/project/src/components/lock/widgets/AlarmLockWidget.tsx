import { faClock } from "@fortawesome/free-solid-svg-icons";
import { useLang } from "@/hooks/useLang";
import { FaIcon } from "@/components/ui/FaIcon";
import { useClockStore } from "@/components/apps/clock/clockStore";
import { clockParts, nextAlarmAt, useClockLocale } from "@/components/apps/clock/clockFormat";
import { useNowMinute } from "@/components/home/widgets/calendarModel";
import { CircleShell, InlineShell, RectShell } from "@/components/lock/widgets/LockWidgetShell";
import type { LockWidgetProps } from "@/components/lock/widgets/lockWidgetTypes";

/** Next enabled alarm from the Clock app; "No alarm" when none is on. */
export default function AlarmLockWidget({ size }: LockWidgetProps) {
  const lang = useLang();
  const loc = useClockLocale();
  const alarms = useClockStore((s) => s.alarms);
  const now = useNowMinute();
  let next: { at: number; label: string; hour: number; minute: number } | null = null;
  for (const alarm of alarms) {
    if (!alarm.enabled) continue;
    const at = nextAlarmAt(alarm, now);
    if (at !== Infinity && (!next || at < next.at)) next = { at, label: alarm.label, hour: alarm.hour, minute: alarm.minute };
  }
  const parts = next ? clockParts(next.hour, next.minute, loc.hour12, lang) : null;
  const time = parts ? `${parts.time}${parts.period ? ` ${parts.period}` : ""}` : lang("UI_LOCKW_NO_ALARM");

  if (size === "inline") return <InlineShell icon={<FaIcon icon={faClock} className="size-[calc(var(--u)*15)]" />} text={time} />;
  if (size === "circle") return <CircleShell top={<FaIcon icon={faClock} className="size-[calc(var(--u)*13)]" />} value={<span className="text-[calc(var(--u)*17)]">{parts ? parts.time : "--"}</span>} />;
  return <RectShell icon={<FaIcon icon={faClock} className="size-[calc(var(--u)*13)]" />} title={lang("UI_LOCKW_ALARM")} value={time} sub={next?.label || undefined} />;
}
