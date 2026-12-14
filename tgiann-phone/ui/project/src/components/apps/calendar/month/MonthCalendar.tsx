import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { useAnim } from "@/lib/anim";
import { pushCalendarView, selectCalendarDate, setCalendarMonth } from "@/store/calendarSlice";
import Tooltip from "@/components/Tooltip";
import { useToday } from "@/components/home/widgets/calendarModel";
import { useCalendarTheme } from "@/components/apps/calendar/calendarTheme";
import { calendarWeekStart, formatDayTitle, formatMonthTitle, formatWeekdayShort, startOfDay } from "@/components/apps/calendar/calendarFormat";
import { useMonthEvents } from "@/components/apps/calendar/useCalendarData";
import { useSwipePaging } from "@/components/apps/calendar/parts/useSwipePaging";
import { layoutMonth, monthRows, type MonthCell } from "@/components/apps/calendar/month/monthModel";
import MonthDays, { GRID_TOP_BLEED } from "@/components/apps/calendar/month/MonthDays";

const shiftMonth = (ms: number, by: number) => {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth() + by, 1).getTime();
};

/** Month title with chevrons, weekday names and the day grid (Figma 249:1283). Swipe / wheel pages months. */
export default function MonthCalendar() {
  const t = useCalendarTheme();
  const lang = useLang();
  const anim = useAnim();
  const dispatch = useAppDispatch();
  const month = useAppSelector((s) => s.calendar.monthCursor);
  const selected = useAppSelector((s) => s.calendar.selectedDate);
  const boot = useAppSelector((s) => s.calendar.boot);
  const today = startOfDay(useToday().getTime());
  const [dir, setDir] = useState<1 | -1>(1);
  const events = useMonthEvents(month);
  const weekStart = calendarWeekStart();
  const rows = monthRows(month, weekStart);
  const layout = layoutMonth(rows, events, boot);

  const page = (by: 1 | -1) => {
    const next = shiftMonth(month, by);
    setDir(by);
    dispatch(setCalendarMonth(next));
    const nextDate = new Date(next);
    const todayDate = new Date(today);
    const hasToday = todayDate.getFullYear() === nextDate.getFullYear() && todayDate.getMonth() === nextDate.getMonth();
    dispatch(selectCalendarDate(hasToday ? today : next));
  };
  const swipe = useSwipePaging(page);

  const pick = (cell: MonthCell) => {
    if (cell.ms === selected) {
      dispatch(pushCalendarView({ name: "day" }));
      return;
    }
    if (!cell.inMonth) {
      const by = cell.ms < month ? -1 : 1;
      setDir(by);
      dispatch(setCalendarMonth(cell.ms));
    }
    dispatch(selectCalendarDate(cell.ms));
  };

  const weekdays = rows[0].map((c) => ({ label: formatWeekdayShort(c.ms), weekend: [0, 6].includes(new Date(c.ms).getDay()) }));
  const chevron = "flex size-[calc(var(--u)*32)] cursor-pointer items-center justify-center rounded-full outline-none transition duration-150 hover:bg-[var(--cal-hover)] active:scale-90";

  return (
    <div className="flex w-full flex-col gap-[calc(var(--u)*16)]">
      <div className="flex w-full items-center justify-between">
        <Tooltip label={lang("UI_CAL_PREV_MONTH")}>
          <button type="button" aria-label={lang("UI_CAL_PREV_MONTH")} onClick={() => page(-1)} className={`${chevron} -ml-[calc(var(--u)*4)]`} style={{ color: t.text, outlineColor: t.accent, ["--cal-hover" as string]: t.hover }}>
            <ChevronLeft strokeWidth={1.6} className="size-[calc(var(--u)*24)]" />
          </button>
        </Tooltip>
        <p className="text-[calc(var(--u)*16)] leading-[calc(var(--u)*22)] font-semibold" style={{ color: t.text }}>
          {formatMonthTitle(month)}
        </p>
        <Tooltip label={lang("UI_CAL_NEXT_MONTH")}>
          <button type="button" aria-label={lang("UI_CAL_NEXT_MONTH")} onClick={() => page(1)} className={`${chevron} -mr-[calc(var(--u)*4)]`} style={{ color: t.text, outlineColor: t.accent, ["--cal-hover" as string]: t.hover }}>
            <ChevronRight strokeWidth={1.6} className="size-[calc(var(--u)*24)]" />
          </button>
        </Tooltip>
      </div>
      <div className="flex flex-col gap-[calc(var(--u)*8)]">
        <div className="relative h-[calc(var(--u)*20)] w-full">
          {weekdays.map((w, i) => (
            <span
              key={w.label + i}
              className="absolute top-0 w-[calc(var(--u)*40)] text-center text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] font-medium"
              style={{ left: `calc(var(--u) * ${10 + (i * 338) / 6 - 20})`, color: w.weekend ? t.weekend : t.muted }}
            >
              {w.label}
            </span>
          ))}
        </div>
        <div className="h-px w-full" style={{ background: t.divider }} />
      </div>
      <div className="relative touch-pan-y overflow-hidden px-[calc(var(--u)*16)] -mx-[calc(var(--u)*16)]" style={{ marginTop: `calc(var(--u) * ${-GRID_TOP_BLEED})` }} {...swipe}>
        <AnimatePresence initial={false} custom={dir} mode="wait">
          <motion.div key={month} custom={dir} {...anim.calMonthPage} className="w-full">
            <MonthDays layout={layout} selected={selected} today={today} onPick={pick} dayLabel={formatDayTitle} />
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
