import store from "@/app/store";
import type { CalendarEvent } from "@/types/calendar";

export const DAY_MS = 86_400_000;

/** Intl locale of the phone language (same rule as the home calendar widget). */
export function calendarLocale(): string {
  const lang = store.getState().lang.current ?? "en";
  return lang === "en" ? "en-US" : lang;
}

/** 0 = weeks start on Sunday (English), 1 = Monday. */
export function calendarWeekStart(): 0 | 1 {
  return (store.getState().lang.current ?? "en") === "en" ? 0 : 1;
}

const cache = new Map<string, Intl.DateTimeFormat>();

function fmt(options: Intl.DateTimeFormatOptions, locale = calendarLocale()) {
  const key = `${locale}|${JSON.stringify(options)}`;
  let f = cache.get(key);
  if (!f) {
    try {
      f = new Intl.DateTimeFormat(locale, options);
    } catch {
      f = new Intl.DateTimeFormat("en-US", options);
    }
    cache.set(key, f);
  }
  return f;
}

function langText(key: string, ...args: (string | number)[]) {
  let text = store.getState().lang.dict[key] ?? key;
  args.forEach((a, i) => {
    text = text.replaceAll(`{${i}}`, String(a));
  });
  return text;
}

export const startOfDay = (ms: number) => {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

export const addDays = (ms: number, days: number) => {
  const d = new Date(ms);
  d.setDate(d.getDate() + days);
  return d.getTime();
};

export const sameDay = (a: number, b: number) => startOfDay(a) === startOfDay(b);

/** "10:00 AM" / "10:00". */
export const formatTime = (ms: number) => fmt({ hour: "2-digit", minute: "2-digit" }).format(ms);

/** "May 15, 2026". */
export const formatDayTitle = (ms: number) => fmt({ month: "long", day: "numeric", year: "numeric" }).format(ms);

/** "May 2026". */
export const formatMonthTitle = (ms: number) => fmt({ month: "long", year: "numeric" }).format(ms);

/** "May 15". */
export const formatShortDate = (ms: number) => fmt({ month: "short", day: "numeric" }).format(ms);

/** "Sun" style weekday label. */
export const formatWeekdayShort = (ms: number) => fmt({ weekday: "short" }).format(ms);

/** "SUN" style weekday header of the date tile icons. */
export const formatWeekdayBadge = (ms: number, locale = calendarLocale()) => fmt({ weekday: "short" }, locale).format(ms).replace(".", "").toLocaleUpperCase(locale);

/** Last moment the event occupies (public events have no end: their start). */
export const eventEnd = (ev: CalendarEvent) => (ev.end === null ? ev.start : Math.max(ev.start, ev.end));

/** Calendar days covered by the event, 1 for a same-day event. */
export const eventDaySpan = (ev: CalendarEvent) => {
  const end = eventEnd(ev);
  const last = end > ev.start ? end - 1 : end;
  return Math.round((startOfDay(last) - startOfDay(ev.start)) / DAY_MS) + 1;
};

/** "10:00 AM - 11:00 AM", "All day", "May 15, 10:00 AM - May 17, 11:00 AM", "10:00 AM" (public, no end). */
export function formatRange(ev: CalendarEvent): string {
  const multi = eventDaySpan(ev) > 1;
  if (ev.allDay) {
    if (!multi) return langText("UI_CAL_ALL_DAY");
    return `${formatShortDate(ev.start)} - ${formatShortDate(addDays(ev.start, eventDaySpan(ev) - 1))}`;
  }
  if (ev.end === null) return formatTime(ev.start);
  if (!multi) return `${formatTime(ev.start)} - ${formatTime(ev.end)}`;
  return `${formatShortDate(ev.start)}, ${formatTime(ev.start)} - ${formatShortDate(ev.end)}, ${formatTime(ev.end)}`;
}

/** Event overlaps the local day starting at `dayMs`. */
export function eventOnDay(ev: CalendarEvent, dayMs: number): boolean {
  const dayEnd = addDays(dayMs, 1);
  const end = eventEnd(ev);
  if (ev.end === null || end === ev.start) return ev.start >= dayMs && ev.start < dayEnd;
  return ev.start < dayEnd && end > dayMs;
}
