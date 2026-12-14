import type { PhoneNotification } from "@/store/notifSlice";
import { useLang } from "@/hooks/useLang";
import { useToday } from "@/components/home/widgets/calendarModel";
import { addDays, formatShortDate, formatTime, formatWeekdayShort, startOfDay } from "@/components/apps/calendar/calendarFormat";

export interface CalendarNotifInfo {
  start: number;
  end: number | null;
  allDay: boolean;
  location: string;
  color: string | null;
}

const MINUTE = 60_000;

/** Event details a calendar reminder carries in its clickData; null for every other notification. */
export function calendarNotifInfo(notif: PhoneNotification): CalendarNotifInfo | null {
  const data = notif.clickData as Record<string, unknown> | null | undefined;
  if (notif.app !== "calendar" || data?.type !== "calendar" || typeof data.start !== "number") return null;
  return {
    start: data.start,
    end: typeof data.end === "number" && data.end > data.start ? data.end : null,
    allDay: data.allDay === true,
    location: typeof data.location === "string" ? data.location.trim() : "",
    color: typeof data.color === "string" ? data.color : null,
  };
}

/** alert lines: relative start ("In 15 min", "Now", "Ended") and the day + time range ("Today, 20:00 - 21:00"). */
export function useCalendarNotifText(info: CalendarNotifInfo) {
  const lang = useLang();
  const now = useToday().getTime();
  const today = startOfDay(now);

  const dayLabel = (ms: number) => {
    const day = startOfDay(ms);
    if (day === today) return lang("UI_NOTIF_CAL_TODAY");
    if (day === addDays(today, 1)) return lang("UI_NOTIF_CAL_TOMORROW");
    if (day === addDays(today, -1)) return lang("UI_NOTIF_CAL_YESTERDAY");
    return `${formatWeekdayShort(ms)}, ${formatShortDate(ms)}`;
  };

  const { start, end, allDay } = info;
  const lastDay = end === null ? start : end - 1;
  const multiDay = startOfDay(lastDay) !== startOfDay(start);
  let range: string;
  if (allDay) range = multiDay ? `${dayLabel(start)} - ${dayLabel(lastDay)}` : `${dayLabel(start)}, ${lang("UI_CAL_ALL_DAY")}`;
  else if (end === null) range = `${dayLabel(start)}, ${formatTime(start)}`;
  else if (multiDay) range = `${dayLabel(start)}, ${formatTime(start)} - ${dayLabel(end)}, ${formatTime(end)}`;
  else range = `${dayLabel(start)}, ${formatTime(start)} - ${formatTime(end)}`;

  let when: string | null = null;
  const minutes = Math.ceil((start - now) / MINUTE);
  if (end !== null && now >= end) when = lang("UI_NOTIF_CAL_ENDED");
  else if (allDay) when = null;
  else if (minutes <= 0) when = lang("UI_NOTIF_CAL_NOW");
  else if (minutes < 60) when = lang("UI_NOTIF_CAL_IN_MINUTES", minutes);
  else if (minutes < 24 * 60) when = lang("UI_NOTIF_CAL_IN_HOURS", Math.round(minutes / 60));

  return { when, range };
}
