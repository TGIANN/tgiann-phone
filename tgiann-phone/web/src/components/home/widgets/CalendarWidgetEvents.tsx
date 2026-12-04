import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { monthKey } from "@/store/calendarSlice";
import type { WidgetTheme } from "@/components/home/widgets/widgetTheme";
import { eventEnd, eventOnDay, formatRange, startOfDay } from "@/components/apps/calendar/calendarFormat";
import { findCategory, useVisibleEvents } from "@/components/apps/calendar/useCalendarData";

interface CalendarWidgetEventsProps {
  today: Date;
  theme: WidgetTheme;
  max: number;
}

/** Today's next events from the calendar store; "No events" until the Calendar app has loaded this month. */
export default function CalendarWidgetEvents({ today, theme, max }: CalendarWidgetEventsProps) {
  const t = useLang();
  const now = today.getTime();
  const loaded = useAppSelector((s) => s.calendar.loadedMonths.includes(monthKey(now)));
  const boot = useAppSelector((s) => s.calendar.boot);
  const all = useVisibleEvents();
  const day = startOfDay(now);
  const events = loaded ? all.filter((ev) => eventOnDay(ev, day) && eventEnd(ev) >= now).slice(0, max) : [];

  if (events.length === 0) {
    return (
      <span className="truncate text-[calc(var(--u)*13)] leading-[calc(var(--u)*17)] font-medium" style={{ color: theme.muted }}>
        {t("UI_WIDGET_CALENDAR_NO_EVENTS")}
      </span>
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-[calc(var(--u)*5)]">
      {events.map((ev) => (
        <div key={ev.key} className="flex min-w-0 gap-[calc(var(--u)*6)]">
          <span className="w-[calc(var(--u)*3)] shrink-0 rounded-full" style={{ background: findCategory(boot, ev.category, ev.source).color }} />
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-[calc(var(--u)*13)] leading-[calc(var(--u)*16)] font-semibold" style={{ color: theme.text }}>
              {ev.title}
            </span>
            <span className="truncate text-[calc(var(--u)*11)] leading-[calc(var(--u)*14)] font-medium" style={{ color: theme.muted }}>
              {formatRange(ev)}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
