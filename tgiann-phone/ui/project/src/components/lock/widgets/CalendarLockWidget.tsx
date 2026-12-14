import { faCalendarDay } from "@fortawesome/free-solid-svg-icons";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { FaIcon } from "@/components/ui/FaIcon";
import { useNowMinute } from "@/components/home/widgets/calendarModel";
import { formatTime, formatWeekdayBadge } from "@/components/apps/calendar/calendarFormat";
import { selectNextEventToday } from "@/store/calendarSelectors";
import { CircleShell, InlineShell, RectShell } from "@/components/lock/widgets/LockWidgetShell";
import type { LockWidgetProps } from "@/components/lock/widgets/lockWidgetTypes";

/** Today in the Calendar: the circle is the date, the others the next event still ahead today. */
export default function CalendarLockWidget({ size }: LockWidgetProps) {
  const lang = useLang();
  const now = useNowMinute();
  const next = useAppSelector((s) => selectNextEventToday(s, now));
  const when = next ? (next.allDay ? lang("UI_LOCKW_ALL_DAY") : formatTime(next.start)) : "";

  if (size === "circle") return <CircleShell top={formatWeekdayBadge(now)} value={<span className="text-[calc(var(--u)*26)]">{new Date(now).getDate()}</span>} />;
  if (size === "inline") return <InlineShell icon={<FaIcon icon={faCalendarDay} className="size-[calc(var(--u)*14)]" />} text={next ? `${when} ${next.title}` : lang("UI_LOCKW_NO_EVENTS")} />;
  return (
    <RectShell
      icon={<FaIcon icon={faCalendarDay} className="size-[calc(var(--u)*13)]" />}
      title={next ? next.title : lang("UI_LOCKW_CALENDAR")}
      value={next ? when : lang("UI_LOCKW_NO_EVENTS")}
      sub={next?.location || undefined}
    />
  );
}
