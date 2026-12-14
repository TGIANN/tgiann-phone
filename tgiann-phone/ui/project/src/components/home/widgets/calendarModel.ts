import { useState } from "react";
import { useAppSelector } from "@/app/hooks";
import { useWhilePhoneOut } from "@/hooks/useClock";

/** Real-world date, refreshed often enough to roll over at midnight. */
export function useToday() {
  const [today, setToday] = useState(() => new Date());
  useWhilePhoneOut(() => setToday(new Date()), 30_000);
  return today;
}

const MINUTE = 60_000;

/** Current time floored to the minute (ms); re-renders only when the minute changes. */
export function useNowMinute() {
  const [minute, setMinute] = useState(() => Math.floor(Date.now() / MINUTE) * MINUTE);
  useWhilePhoneOut(() => setMinute(Math.floor(Date.now() / MINUTE) * MINUTE), 30_000);
  return minute;
}

/** Local midnight (ms) of today; re-renders only when the day rolls over. */
export function useDayStart() {
  const [day, setDay] = useState(() => new Date().setHours(0, 0, 0, 0));
  useWhilePhoneOut(() => setDay(new Date().setHours(0, 0, 0, 0)), 30_000);
  return day;
}

export interface CalendarLocale {
  locale: string;
  /** 0 = weeks start on Sunday, 1 = Monday. */
  weekStart: 0 | 1;
}

export function useCalendarLocale(): CalendarLocale {
  const lang = useAppSelector((s) => s.lang.current) ?? "en";
  return lang === "en" ? { locale: "en-US", weekStart: 0 } : { locale: lang, weekStart: 1 };
}

const format = (date: Date, locale: string, options: Intl.DateTimeFormatOptions) => {
  try {
    return new Intl.DateTimeFormat(locale, options).format(date);
  } catch {
    return new Intl.DateTimeFormat("en-US", options).format(date);
  }
};

export const weekdayName = (date: Date, { locale }: CalendarLocale) => format(date, locale, { weekday: "long" });
export const monthName = (date: Date, { locale }: CalendarLocale) => format(date, locale, { month: "long" });

/** One-letter weekday headers in display order (2026-01-04 is a Sunday). */
export const weekdayLetters = ({ locale, weekStart }: CalendarLocale) =>
  Array.from({ length: 7 }, (_, i) => format(new Date(2026, 0, 4 + weekStart + i), locale, { weekday: "narrow" }));

/** Day numbers of the month laid out in weeks; null pads the first and last week. */
export function monthCells(date: Date, weekStart: 0 | 1): (number | null)[] {
  const first = new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  const days = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  const lead = (first - weekStart + 7) % 7;
  const cells: (number | null)[] = Array.from({ length: lead }, () => null);
  for (let d = 1; d <= days; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}
