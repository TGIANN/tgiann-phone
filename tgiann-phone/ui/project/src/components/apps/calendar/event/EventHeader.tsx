import { ChevronsRight } from "lucide-react";
import { useAppDispatch } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { popCalendarView } from "@/store/calendarSlice";
import type { CalendarEvent } from "@/types/calendar";
import { useCalendarTheme } from "@/components/apps/calendar/calendarTheme";
import { addDays, eventDaySpan, formatDayTitle, formatMonthTitle } from "@/components/apps/calendar/calendarFormat";

function DayBadge({ ms }: { ms: number }) {
  const t = useCalendarTheme();
  return (
    <span
      className="flex size-[calc(var(--u)*30)] items-center justify-center rounded-full text-[calc(var(--u)*16)] font-semibold tabular-nums"
      style={{ background: t.accent, color: t.onAccent }}
      title={formatDayTitle(ms)}
    >
      {new Date(ms).getDate()}
    </span>
  );
}

/** Back pill, title, month and the start ≫ end day badge (Figma 918:9567). */
export default function EventHeader({ event }: { event: CalendarEvent | undefined }) {
  const t = useCalendarTheme();
  const lang = useLang();
  const dispatch = useAppDispatch();
  const span = event ? eventDaySpan(event) : 1;

  return (
    <div className="flex flex-col gap-[calc(var(--u)*18)]">
      <button
        type="button"
        onClick={() => dispatch(popCalendarView())}
        className="h-[calc(var(--u)*33)] w-fit cursor-pointer rounded-full px-[calc(var(--u)*22)] text-[calc(var(--u)*13)] leading-[calc(var(--u)*20)] font-semibold uppercase outline-none transition duration-150 hover:opacity-80 active:scale-95"
        style={{ background: t.dark ? "#323232" : t.button, boxShadow: t.dark ? "none" : t.cardShadow, color: t.muted, outlineColor: t.accent }}
      >
        {lang("UI_CAL_BACK")}
      </button>
      {event && (
        <div className="flex items-end justify-between gap-[calc(var(--u)*12)]">
          <div className="flex min-w-0 flex-col gap-[calc(var(--u)*4)]">
            <p className="text-[calc(var(--u)*18)] leading-[calc(var(--u)*25)] font-bold break-words" style={{ color: t.text }}>
              {event.title}
            </p>
            <p className="text-[calc(var(--u)*18)] leading-[calc(var(--u)*24)]" style={{ color: t.text }}>
              {formatMonthTitle(event.start)}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-[calc(var(--u)*6)] pb-[calc(var(--u)*2)]">
            <DayBadge ms={event.start} />
            {span > 1 && (
              <>
                <ChevronsRight strokeWidth={1.8} className="size-[calc(var(--u)*18)]" style={{ color: t.muted }} />
                <DayBadge ms={addDays(event.start, span - 1)} />
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
