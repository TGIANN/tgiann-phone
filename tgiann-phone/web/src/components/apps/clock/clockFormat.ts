import { useEditorLocale, type EditorLocale } from "@/components/apps/calendar/editor/editorUtils";

export type ClockLocale = EditorLocale;
export const useClockLocale = useEditorLocale;

type Lang = (key: string, ...args: (string | number)[]) => string;

export const pad2 = (n: number) => String(Math.floor(n)).padStart(2, "0");

export const ALL_DAYS = 127;
const WEEKDAYS = 62;
const WEEKENDS = 65;

/** "07:33" + "am" on 12-hour locales, "19:33" and no period otherwise. */
export function clockParts(hour: number, minute: number, hour12: boolean, lang: Lang) {
  if (!hour12) return { time: `${pad2(hour)}:${pad2(minute)}`, period: null };
  return { time: `${pad2(hour % 12 || 12)}:${pad2(minute)}`, period: lang(hour < 12 ? "UI_CLOCK_AM" : "UI_CLOCK_PM") };
}

/** "00:15:00" */
export function formatHms(ms: number) {
  const total = Math.max(0, Math.round(ms / 1000));
  return `${pad2(total / 3600)}:${pad2((total % 3600) / 60)}:${pad2(total % 60)}`;
}

/** Countdown: whole seconds rounded up, so it shows 00:00:01 until the very end. */
export const formatCountdown = (ms: number) => formatHms(Math.ceil(Math.max(0, ms) / 1000) * 1000);

/** "05:13.42", "1:05:13.42" past an hour. */
export function formatStopwatch(ms: number) {
  const cs = Math.floor(Math.max(0, ms) / 10);
  const hours = Math.floor(cs / 360000);
  const body = `${pad2((cs % 360000) / 6000)}:${pad2((cs % 6000) / 100)}.${pad2(cs % 100)}`;
  return hours > 0 ? `${hours}:${body}` : body;
}

/** Weekday indexes (0 = Sunday) in the locale's display order. */
export const dayOrder = (loc: ClockLocale) => Array.from({ length: 7 }, (_, i) => (loc.weekStart + i) % 7);

const shortDayFormat = new Map<string, Intl.DateTimeFormat>();

/** "Mon" style name of weekday `day` (2026-01-04 is a Sunday). */
export function shortDay(day: number, loc: ClockLocale) {
  let fmt = shortDayFormat.get(loc.locale);
  if (!fmt) {
    try {
      fmt = new Intl.DateTimeFormat(loc.locale, { weekday: "short" });
    } catch {
      fmt = new Intl.DateTimeFormat("en-US", { weekday: "short" });
    }
    shortDayFormat.set(loc.locale, fmt);
  }
  return fmt.format(new Date(2026, 0, 4 + day));
}

/** "Ring once", "Every day", "Weekdays", "Weekends" or "Mon, Wed, Fri". */
export function repeatText(days: number, loc: ClockLocale, lang: Lang) {
  if (days === 0) return lang("UI_CLOCK_REPEAT_ONCE");
  if (days === ALL_DAYS) return lang("UI_CLOCK_REPEAT_DAILY");
  if (days === WEEKDAYS) return lang("UI_CLOCK_REPEAT_WEEKDAYS");
  if (days === WEEKENDS) return lang("UI_CLOCK_REPEAT_WEEKENDS");
  return dayOrder(loc)
    .filter((d) => (days >> d) & 1)
    .map((d) => shortDay(d, loc))
    .join(", ");
}

/** "8 h 59 min", "2 d 3 h", "less than a minute". */
export function durationText(ms: number, lang: Lang) {
  const minutes = Math.floor(ms / 60000);
  if (minutes < 1) return lang("UI_CLOCK_DUR_LESS_MINUTE");
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;
  if (days > 0) return lang("UI_CLOCK_DUR_DAYS_HOURS", days, hours);
  if (hours > 0) return mins > 0 ? lang("UI_CLOCK_DUR_HOURS_MINUTES", hours, mins) : lang("UI_CLOCK_DUR_HOURS", hours);
  return lang("UI_CLOCK_DUR_MINUTES", mins);
}

/** Next ring of an alarm strictly after `from` (epoch ms); Infinity when no weekday is picked. */
export function nextAlarmAt(alarm: { hour: number; minute: number; days: number }, from: number) {
  const d = new Date(from);
  for (let i = 0; i < 8; i++) {
    d.setHours(alarm.hour, alarm.minute, 0, 0);
    const at = d.getTime();
    if (at > from && (alarm.days === 0 || (alarm.days >> d.getDay()) & 1)) return at;
    d.setDate(d.getDate() + 1);
  }
  return Infinity;
}
