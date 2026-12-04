import { CalendarDays, ChevronLeft } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { popCalendarView, pushCalendarView, resetCalendarNav } from "@/store/calendarSlice";
import { useToday } from "@/components/home/widgets/calendarModel";
import { alpha, useCalendarTheme } from "@/components/apps/calendar/calendarTheme";
import { useEnsureMonths, useVisibleEvents, findCategory } from "@/components/apps/calendar/useCalendarData";
import { formatDayTitle, startOfDay } from "@/components/apps/calendar/calendarFormat";
import RoundButton from "@/components/apps/calendar/parts/RoundButton";
import CalendarFab from "@/components/apps/calendar/parts/CalendarFab";
import WeekStrip from "@/components/apps/calendar/day/WeekStrip";
import Timeline from "@/components/apps/calendar/day/Timeline";
import { layoutDay } from "@/components/apps/calendar/day/timelineLayout";

const MAX_ALL_DAY = 3;

/** Day screen (Figma 249:1533 / 249:1653): date header, week strip, all-day row and the hourly timeline. */
export default function DayView() {
  const t = useCalendarTheme();
  const lang = useLang();
  const dispatch = useAppDispatch();
  const selected = useAppSelector((s) => s.calendar.selectedDate);
  const boot = useAppSelector((s) => s.calendar.boot);
  useEnsureMonths(selected);
  const now = useToday().getTime();
  const events = useVisibleEvents();
  const { blocks, allDay } = layoutDay(events, selected);
  const nowMin = startOfDay(now) === selected ? (now - selected) / 60_000 : null;

  return (
    <div className="absolute inset-0 flex flex-col pt-[calc(var(--u)*60)]" style={{ background: t.bg }}>
      <div className="flex items-center justify-between px-[calc(var(--u)*16)]">
        <RoundButton icon={ChevronLeft} label={lang("UI_CAL_BACK")} onPress={() => dispatch(popCalendarView())} />
        <p className="text-[calc(var(--u)*18)] leading-[calc(var(--u)*24)] font-medium" style={{ color: t.text }}>
          {formatDayTitle(selected)}
        </p>
        <RoundButton icon={CalendarDays} label={lang("UI_CAL_MONTH_VIEW")} onPress={() => dispatch(resetCalendarNav())} />
      </div>
      <div className="mt-[calc(var(--u)*20)]">
        <WeekStrip />
      </div>
      {allDay.length > 0 && (
        <div className="mt-[calc(var(--u)*12)] flex flex-wrap items-center gap-[calc(var(--u)*6)] px-[calc(var(--u)*16)]">
          <span className="mr-[calc(var(--u)*4)] text-[calc(var(--u)*12)] font-semibold uppercase" style={{ color: t.muted }}>
            {lang("UI_CAL_ALL_DAY")}
          </span>
          {allDay.slice(0, MAX_ALL_DAY).map((ev) => {
            const color = findCategory(boot, ev.category, ev.source).color;
            return (
              <button
                key={ev.key}
                type="button"
                onClick={() => dispatch(pushCalendarView({ name: "event", key: ev.key }))}
                className="flex max-w-[calc(var(--u)*150)] cursor-pointer items-center gap-[calc(var(--u)*6)] rounded-full px-[calc(var(--u)*10)] py-[calc(var(--u)*4)] outline-none transition duration-150 hover:brightness-110"
                style={{ background: alpha(color, 0.18), color: t.text, outlineColor: t.accent }}
              >
                <span className="size-[calc(var(--u)*8)] shrink-0 rounded-full" style={{ background: color }} />
                <span className="truncate text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)] font-medium">{ev.title}</span>
              </button>
            );
          })}
          {allDay.length > MAX_ALL_DAY && (
            <span className="text-[calc(var(--u)*12)] font-medium" style={{ color: t.muted }}>
              {lang("UI_CAL_MORE", allDay.length - MAX_ALL_DAY)}
            </span>
          )}
        </div>
      )}
      <div className="mt-[calc(var(--u)*16)] flex min-h-0 flex-1 flex-col">
        <Timeline day={selected} blocks={blocks} nowMin={nowMin} />
      </div>
      <CalendarFab />
    </div>
  );
}
