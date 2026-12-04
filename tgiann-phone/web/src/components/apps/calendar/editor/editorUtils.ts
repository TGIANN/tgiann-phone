import { useCalendarLocale, type CalendarLocale } from "@/components/home/widgets/calendarModel";

export const DAY_MS = 86_400_000;
export const LAST_MINUTE = 23 * 60 + 59;

export const LIMITS = {
  personalTitle: 80,
  location: 80,
  personalDescription: 1000,
  spanDays: 31,
  publicTitleMin: 3,
  publicTitle: 100,
  publicDescriptionMin: 10,
  publicDescription: 4000,
  image: 500,
  aheadDays: 365,
};

export const startOfDay = (ms: number) => {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

export const startOfMonth = (ms: number) => {
  const d = new Date(ms);
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

export const addDays = (dayMs: number, days: number) => {
  const d = new Date(dayMs);
  d.setDate(d.getDate() + days);
  return d.getTime();
};

export const addMonths = (monthMs: number, months: number) => {
  const d = new Date(monthMs);
  d.setMonth(d.getMonth() + months, 1);
  return d.getTime();
};

export const daysBetween = (from: number, to: number) => Math.round((startOfDay(to) - startOfDay(from)) / DAY_MS);

export const minutesOf = (ms: number) => {
  const d = new Date(ms);
  return d.getHours() * 60 + d.getMinutes();
};

export const atMinutes = (dayMs: number, minutes: number) => {
  const d = new Date(dayMs);
  d.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
  return d.getTime();
};

/** Next full hour when the day is today, 09:00 otherwise. */
export function defaultStartMinutes(dayMs: number) {
  const now = new Date();
  if (startOfDay(now.getTime()) !== startOfDay(dayMs)) return 9 * 60;
  return Math.min(23 * 60, (now.getHours() + 1) * 60);
}

export const clampMinutes = (minutes: number) => Math.min(LAST_MINUTE, Math.max(0, minutes));

const format = (date: Date, locale: string, options: Intl.DateTimeFormatOptions) => {
  try {
    return new Intl.DateTimeFormat(locale, options).format(date);
  } catch {
    return new Intl.DateTimeFormat("en-US", options).format(date);
  }
};

export interface EditorLocale extends CalendarLocale {
  hour12: boolean;
}

export function useEditorLocale(): EditorLocale {
  const cal = useCalendarLocale();
  return { ...cal, hour12: usesHour12(cal.locale) };
}

const hour12Cache = new Map<string, boolean>();

function usesHour12(locale: string) {
  let value = hour12Cache.get(locale);
  if (value === undefined) {
    try {
      value = new Intl.DateTimeFormat(locale, { hour: "numeric" }).resolvedOptions().hour12 ?? false;
    } catch {
      value = false;
    }
    hour12Cache.set(locale, value);
  }
  return value;
}

export const formatDate = (ms: number, { locale }: EditorLocale) => format(new Date(ms), locale, { month: "short", day: "numeric", year: "numeric" });

export const formatLongDay = (ms: number, { locale }: EditorLocale) => format(new Date(ms), locale, { weekday: "long", month: "long", day: "numeric" });

export const formatMonthYear = (ms: number, { locale }: EditorLocale) => format(new Date(ms), locale, { month: "long", year: "numeric" });

export const formatClock = (minutes: number, { locale, hour12 }: EditorLocale) =>
  format(new Date(2026, 0, 1, Math.floor(minutes / 60), minutes % 60), locale, { hour: "numeric", minute: "2-digit", hour12 });

export const pad2 = (n: number) => String(n).padStart(2, "0");

/** "930", "9:30", "21.05", "9" → minutes; 12h input takes the AM/PM flag. */
export function parseClock(text: string, hour12: boolean, pm: boolean): number | null {
  const m = /^\s*(\d{1,2})(?:\s*[:.]?\s*(\d{2}))?\s*$/.exec(text);
  if (!m) return null;
  let h = Number(m[1]);
  const min = m[2] === undefined ? 0 : Number(m[2]);
  if (min > 59) return null;
  if (hour12) {
    if (h < 1 || h > 12) return null;
    h = (h % 12) + (pm ? 12 : 0);
  } else if (h > 23) {
    return null;
  }
  return h * 60 + min;
}

export const isImageUrl = (url: string) => /^https?:\/\/\S+$/i.test(url) && url.length <= LIMITS.image;

/** Reminder minutes → lang key + args. */
export function reminderText(minutes: number | null, lang: (key: string, ...args: (string | number)[]) => string) {
  if (minutes === null) return lang("UI_CAL_ED_REMINDER_NONE");
  if (minutes === 0) return lang("UI_CAL_ED_REMINDER_AT");
  if (minutes % 1440 === 0) return minutes === 1440 ? lang("UI_CAL_ED_REMINDER_DAY") : lang("UI_CAL_ED_REMINDER_DAYS", minutes / 1440);
  if (minutes % 60 === 0) return minutes === 60 ? lang("UI_CAL_ED_REMINDER_HOUR") : lang("UI_CAL_ED_REMINDER_HOURS", minutes / 60);
  return lang("UI_CAL_ED_REMINDER_MIN", minutes);
}
