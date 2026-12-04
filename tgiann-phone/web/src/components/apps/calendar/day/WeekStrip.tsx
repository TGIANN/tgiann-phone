import { motion } from "motion/react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useAnim } from "@/lib/anim";
import { selectCalendarDate, setCalendarMonth } from "@/store/calendarSlice";
import { useCalendarTheme } from "@/components/apps/calendar/calendarTheme";
import { addDays, calendarWeekStart, eventOnDay, formatDayTitle, formatWeekdayShort } from "@/components/apps/calendar/calendarFormat";
import { findCategory, useVisibleEvents } from "@/components/apps/calendar/useCalendarData";
import { useSwipePaging } from "@/components/apps/calendar/parts/useSwipePaging";

const colX = (i: number) => 28 + (i * 334) / 6;
const PILL_W = 44;
const PILL_H = 80;

/** Week of the selected day (Figma 249:1565): weekday, date and an event dot; the pill slides to the tapped day. Swipe pages weeks. */
export default function WeekStrip() {
  const t = useCalendarTheme();
  const anim = useAnim();
  const dispatch = useAppDispatch();
  const selected = useAppSelector((s) => s.calendar.selectedDate);
  const boot = useAppSelector((s) => s.calendar.boot);
  const events = useVisibleEvents();
  const lead = (new Date(selected).getDay() - calendarWeekStart() + 7) % 7;
  const weekStart = addDays(selected, -lead);
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const select = (ms: number) => {
    dispatch(selectCalendarDate(ms));
    dispatch(setCalendarMonth(ms));
  };
  const swipe = useSwipePaging((dir) => select(addDays(selected, dir * 7)), false);

  return (
    <div className="relative h-[calc(var(--u)*80)] w-full shrink-0 touch-pan-y" {...swipe}>
      <motion.div
        initial={false}
        animate={{ x: `calc(var(--u) * ${colX(lead) - PILL_W / 2})` }}
        transition={anim.calSelect.transition}
        className="absolute top-0 left-0 rounded-full"
        style={{ width: `calc(var(--u) * ${PILL_W})`, height: `calc(var(--u) * ${PILL_H})`, background: t.accent }}
      />
      {days.map((ms, i) => {
        const isSel = i === lead;
        const first = events.find((ev) => eventOnDay(ev, ms));
        const dot = isSel ? t.onAccent : first ? findCategory(boot, first.category, first.source).color : t.dot;
        return (
          <button
            key={ms}
            type="button"
            aria-label={formatDayTitle(ms)}
            aria-pressed={isSel}
            onClick={() => select(ms)}
            className="absolute top-0 flex cursor-pointer flex-col items-center gap-[calc(var(--u)*8)] rounded-full pt-[calc(var(--u)*8)] outline-none transition-colors duration-150"
            style={{ left: `calc(var(--u) * ${colX(i) - PILL_W / 2})`, width: `calc(var(--u) * ${PILL_W})`, height: `calc(var(--u) * ${PILL_H})`, outlineColor: t.accent }}
          >
            <span className="text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] font-medium" style={{ color: isSel ? t.onAccent : t.muted }}>
              {formatWeekdayShort(ms)}
            </span>
            <span className="text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] font-medium tabular-nums" style={{ color: isSel ? t.onAccent : t.text }}>
              {String(new Date(ms).getDate()).padStart(2, "0")}
            </span>
            <span className="size-[calc(var(--u)*8)] rounded-full" style={{ background: dot }} />
          </button>
        );
      })}
    </div>
  );
}
