import { useAppDispatch } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { pushCalendarView } from "@/store/calendarSlice";
import type { CalendarEvent } from "@/types/calendar";
import { useCalendarTheme } from "@/components/apps/calendar/calendarTheme";
import { useCategory } from "@/components/apps/calendar/useCalendarData";
import { formatRange, formatShortDate } from "@/components/apps/calendar/calendarFormat";
import CategoryIcon from "@/components/apps/calendar/CategoryIcon";

interface EventRowProps {
  event: CalendarEvent;
  /** Prefix the time with the date (rows that are not on the selected day). */
  showDate?: boolean;
}

/** Upcoming event card (Figma 249:1348): category circle, title, time range, status dot. Opens the event. */
export default function EventRow({ event, showDate = false }: EventRowProps) {
  const t = useCalendarTheme();
  const lang = useLang();
  const dispatch = useAppDispatch();
  const category = useCategory(event.category, event.source);
  const pending = event.source === "public" && !event.approved;
  const range = formatRange(event);

  return (
    <button
      type="button"
      onClick={() => dispatch(pushCalendarView({ name: "event", key: event.key }))}
      className="flex h-[calc(var(--u)*76)] w-full cursor-pointer items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*12)] p-[calc(var(--u)*8)] pr-[calc(var(--u)*16)] text-left outline-none transition duration-150 hover:brightness-[0.97] active:scale-[0.985]"
      style={{ background: t.card, boxShadow: t.cardShadow, outlineColor: t.accent }}
    >
      <CategoryIcon category={category} size={60} />
      <span className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*5)]">
        <span className="truncate text-[calc(var(--u)*16)] leading-[1.35] font-medium" style={{ color: t.textSoft }}>
          {event.title}
        </span>
        <span className="truncate text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] font-medium" style={{ color: t.muted }}>
          {showDate && !range.includes(formatShortDate(event.start)) ? `${formatShortDate(event.start)} · ${range}` : range}
        </span>
      </span>
      {pending && (
        <span className="shrink-0 rounded-full px-[calc(var(--u)*8)] py-[calc(var(--u)*2)] text-[calc(var(--u)*11)] leading-[calc(var(--u)*16)] font-semibold" style={{ color: t.warning, border: `1px solid ${t.warning}` }}>
          {lang("UI_CAL_PENDING")}
        </span>
      )}
      <span className="size-[calc(var(--u)*6)] shrink-0 rounded-full" style={{ background: pending ? t.warning : category.color }} />
    </button>
  );
}
