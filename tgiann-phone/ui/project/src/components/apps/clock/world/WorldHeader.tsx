import { useState } from "react";
import { useLang } from "@/hooks/useLang";
import { useWhilePhoneOut } from "@/hooks/useClock";
import { clockParts, pad2, useClockLocale } from "@/components/apps/clock/clockFormat";
import type { ClockTheme } from "@/components/apps/clock/clockTheme";
import FixedDigits from "@/components/apps/clock/common/FixedDigits";

const zoneNames = new Map<string, string>();
const dateFormats = new Map<string, Intl.DateTimeFormat>();

function zoneName(locale: string, date: Date) {
  let name = zoneNames.get(locale);
  if (name === undefined) {
    try {
      name = new Intl.DateTimeFormat(locale, { timeZoneName: "long" }).formatToParts(date).find((p) => p.type === "timeZoneName")?.value ?? "";
    } catch {
      name = "";
    }
    zoneNames.set(locale, name);
  }
  return name;
}

function dateLabel(locale: string, date: Date) {
  let fmt = dateFormats.get(locale);
  if (!fmt) {
    try {
      fmt = new Intl.DateTimeFormat(locale, { weekday: "short", month: "short", day: "2-digit" });
    } catch {
      fmt = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "2-digit" });
    }
    dateFormats.set(locale, fmt);
  }
  return fmt.format(date);
}

/** Local time with ticking seconds (minutes and seconds in the accent), time zone name and date under it. */
export default function WorldHeader({ t }: { t: ClockTheme }) {
  const lang = useLang();
  const loc = useClockLocale();
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));
  useWhilePhoneOut(() => setNow(Math.floor(Date.now() / 1000)));

  const date = new Date(now * 1000);
  const { time, period } = clockParts(date.getHours(), date.getMinutes(), loc.hour12, lang);
  const [hh, mm] = time.split(":");
  const zone = zoneName(loc.locale, date);

  return (
    <div className="absolute inset-x-[calc(var(--u)*16)] top-[calc(var(--u)*124)] flex flex-col items-center gap-[calc(var(--u)*12)]">
      <p className="flex items-baseline whitespace-nowrap font-light tabular-nums" style={{ color: t.text }}>
        <span className="text-[calc(var(--u)*48)] leading-[calc(var(--u)*58)]">
          <FixedDigits text={`${hh}:`} />
        </span>
        <span className="text-[calc(var(--u)*48)] leading-[calc(var(--u)*58)]" style={{ color: t.accent }}>
          <FixedDigits text={`${mm}:${pad2(date.getSeconds())}`} />
        </span>
        {period && <span className="ml-[calc(var(--u)*6)] text-[calc(var(--u)*28)] leading-[calc(var(--u)*35)]">{period}</span>}
      </p>
      <p className="max-w-full truncate text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]" style={{ color: t.muted }}>
        {zone ? `${zone} | ${dateLabel(loc.locale, date)}` : dateLabel(loc.locale, date)}
      </p>
    </div>
  );
}
