import { formatWeekdayBadge } from "@/components/apps/calendar/calendarFormat";

const RED = "#ff3b30";
const INK = "#1c1c1e";

interface CalendarDateFaceProps {
  /** Day shown (ms). */
  ms: number;
  /** Intl locale of the weekday; the phone language when omitted. */
  locale?: string;
  weekdayColor?: string;
  dayColor?: string;
}

/** Weekday and date of the Calendar tile in a 60x60 viewBox, filling its box; the caller paints the face. */
export function CalendarDateFace({ ms, locale, weekdayColor = RED, dayColor = INK }: CalendarDateFaceProps) {
  return (
    <svg viewBox="0 0 60 60" className="absolute inset-0 block size-full font-inter" aria-hidden="true">
      <text x="30" y="17.5" textAnchor="middle" fill={weekdayColor} fontSize="11.5" fontWeight="600" letterSpacing="0.2">
        {formatWeekdayBadge(ms, locale)}
      </text>
      <text x="30" y="48" textAnchor="middle" fill={dayColor} fontSize="34" fontWeight="400" letterSpacing="-1" style={{ fontVariantNumeric: "tabular-nums" }}>
        {new Date(ms).getDate()}
      </text>
    </svg>
  );
}
