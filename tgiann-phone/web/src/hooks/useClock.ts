import { useEffect, useState } from "react";
import { useAppSelector } from "@/app/hooks";

const MINUTE = 60000;
const DATE_LABEL = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric" });

function pad(n: number) {
  return String(n).padStart(2, "0");
}

const currentMinute = () => Math.floor(Date.now() / MINUTE);

/** Runs `tick` every `ms` while the phone is out, and once right when it comes out; no timer while it is put away. */
export function useWhilePhoneOut(tick: () => void, ms = 1000) {
  const out = useAppSelector((s) => s.phone.open);

  useEffect(() => {
    if (!out) return;
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, ms);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [out, tick, ms]);
}

/** Live clock for the phone UI. `hhmm` = "16:20", `dateLabel` = "Sat, Apr 11". Re-renders only when the minute changes. */
export function useClock() {
  const [minute, setMinute] = useState(currentMinute);
  useWhilePhoneOut(() => setMinute(currentMinute()));

  const now = new Date(minute * MINUTE);
  return {
    hours: pad(now.getHours()),
    minutes: pad(now.getMinutes()),
    hhmm: `${pad(now.getHours())}:${pad(now.getMinutes())}`,
    dateLabel: DATE_LABEL.format(now),
  };
}

const elapsedKey = (items: readonly { time: number }[]) => items.map((item) => Math.floor((Date.now() - item.time) / MINUTE)).join(",");

/** Re-renders when a whole-minute age ("now", "4m", "2h") of any of these items changes; checked every second. */
export function useElapsedMinutes(items: readonly { time: number }[]) {
  const [, setKey] = useState(() => elapsedKey(items));
  useWhilePhoneOut(() => setKey(elapsedKey(items)));
}
