import { calendarLocale } from "@/components/apps/calendar/calendarFormat";

const listDates = new Map<string, Intl.DateTimeFormat>();

/** List card date: "22 April". */
export function formatNoteDate(ms: number): string {
  const locale = calendarLocale();
  let format = listDates.get(locale);
  if (!format) {
    format = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long" });
    listDates.set(locale, format);
  }
  return format.format(ms);
}

/** Editor meta date: "19 April 2025 4:24 pm Sat". */
export function formatNoteMeta(ms: number): string {
  const d = new Date(ms);
  const locale = calendarLocale();
  const date = d.toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" });
  const time = d.toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit", hour12: true }).toLowerCase();
  const weekday = d.toLocaleDateString(locale, { weekday: "short" });
  return `${date} ${time} ${weekday}`;
}
