import { useAppDispatch } from "@/app/hooks";
import { pushCalendarView } from "@/store/calendarSlice";
import { alpha, textOn, useCalendarTheme } from "@/components/apps/calendar/calendarTheme";
import { useCategory } from "@/components/apps/calendar/useCalendarData";
import { formatRange } from "@/components/apps/calendar/calendarFormat";
import { HOUR_H, minutesToU, type TimelineBlock } from "@/components/apps/calendar/day/timelineLayout";

const RIGHT_EDGE = 390;

interface TimelineBlockViewProps {
  block: TimelineBlock;
  /** Left edge of the event area in u. */
  left: number;
}

/** Event block on the day timeline (Figma 249:1630): category fill, title, time, location; pending public events are pale with a colored edge. */
export default function TimelineBlockView({ block, left }: TimelineBlockViewProps) {
  const t = useCalendarTheme();
  const dispatch = useAppDispatch();
  const { event, from, to, col, cols } = block;
  const category = useCategory(event.category, event.source);
  const pending = event.source === "public" && !event.approved;
  const fill = pending ? alpha(category.color, t.dark ? 0.35 : 0.25) : category.color;
  const ink = pending ? { text: t.text, sub: t.muted } : textOn(category.color);
  const width = (RIGHT_EDGE - left) / cols;
  const height = ((to - from) / 60) * HOUR_H;
  const compact = height < 48;

  return (
    <button
      type="button"
      onClick={() => dispatch(pushCalendarView({ name: "event", key: event.key }))}
      className="absolute flex cursor-pointer flex-col items-start overflow-hidden text-left outline-none transition duration-150 hover:brightness-105 focus-visible:-outline-offset-2 active:brightness-95"
      style={{
        left: `calc(var(--u) * ${left + col * width})`,
        top: `calc(var(--u) * ${minutesToU(from)})`,
        width: `calc(var(--u) * ${width - (cols > 1 ? 1 : 0)})`,
        height: `calc(var(--u) * ${height})`,
        background: fill,
        borderLeft: pending ? `calc(var(--u) * 3) solid ${category.color}` : undefined,
        padding: height >= 76 ? "calc(var(--u) * 16)" : "calc(var(--u) * 4) calc(var(--u) * 16)",
        justifyContent: height >= 76 ? "flex-start" : "center",
        gap: "calc(var(--u) * 5)",
        outlineColor: t.accent,
      }}
    >
      <span className="w-full truncate text-[calc(var(--u)*16)] leading-[1.35] font-medium" style={{ color: ink.text }}>
        {event.title}
      </span>
      {!compact && (
        <span className="w-full truncate text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] font-medium" style={{ color: ink.sub }}>
          {formatRange(event)}
        </span>
      )}
      {!compact && event.location && height >= 110 && (
        <span className="w-full truncate text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] font-medium" style={{ color: ink.sub }}>
          {event.location}
        </span>
      )}
    </button>
  );
}
