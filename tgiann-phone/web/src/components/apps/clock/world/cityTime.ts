const formats = new Map<string, Intl.DateTimeFormat | null>();

function formatFor(tz: string) {
  let fmt = formats.get(tz);
  if (fmt === undefined) {
    try {
      fmt = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" });
    } catch {
      fmt = null;
    }
    formats.set(tz, fmt);
  }
  return fmt;
}

export interface CityClock {
  hour: number;
  minute: number;
  /** Calendar day in the city minus the local day: -1 yesterday, 0 today, 1 tomorrow. */
  dayDiff: number;
  /** City UTC offset minus the local one, in minutes. */
  diffMinutes: number;
}

/** Wall clock of a time zone at `now`; null when the browser does not know the zone. */
export function cityClock(tz: string, now: number): CityClock | null {
  const fmt = formatFor(tz);
  if (!fmt) return null;
  const parts: Record<string, number> = {};
  for (const part of fmt.formatToParts(new Date(now))) {
    if (part.type !== "literal") parts[part.type] = Number(part.value);
  }
  const hour = parts.hour % 24;
  const cityDay = Date.UTC(parts.year, parts.month - 1, parts.day);
  const wall = cityDay + (hour * 60 + parts.minute) * 60000;
  const local = new Date(now);
  const localDay = Date.UTC(local.getFullYear(), local.getMonth(), local.getDate());
  const offset = Math.round((wall - Math.floor(now / 60000) * 60000) / 60000);
  return {
    hour,
    minute: parts.minute,
    dayDiff: Math.round((cityDay - localDay) / 86400000),
    diffMinutes: offset + local.getTimezoneOffset(),
  };
}

/** "+5 h", "-6 h", "+5:30 h"; empty when the city shares the local offset. */
export function offsetText(diffMinutes: number) {
  if (diffMinutes === 0) return "";
  const sign = diffMinutes > 0 ? "+" : "-";
  const abs = Math.abs(diffMinutes);
  const mins = abs % 60;
  return `${sign}${Math.floor(abs / 60)}${mins ? `:${String(mins).padStart(2, "0")}` : ""}`;
}
