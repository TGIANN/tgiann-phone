import { memo } from "react";
import { ChevronDown, ChevronUp, Minus } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import IconButton from "@/components/common/IconButton";
import {
  clockParts,
  useClockLocale,
} from "@/components/apps/clock/clockFormat";
import { moveCity, removeCity } from "@/components/apps/clock/clockActions";
import { cityClock, offsetText } from "@/components/apps/clock/world/cityTime";
import type { WorldCity } from "@/components/apps/clock/world/cities";
import type { ClockTheme } from "@/components/apps/clock/clockTheme";
import Tooltip from "@/components/Tooltip";

interface CityCardProps {
  city: WorldCity;
  now: number;
  t: ClockTheme;
  editing: boolean;
  first: boolean;
  last: boolean;
}

const DAY_KEYS: Record<string, string> = {
  "-1": "UI_CLOCK_YESTERDAY",
  "0": "UI_CLOCK_TODAY",
  "1": "UI_CLOCK_TOMORROW",
};
const EDIT_SHIFT = 40;

/** City row: name with "Today, -6 h" under it, its time on the right; edit mode swaps the time for move buttons. */
function CityCard({ city, now, t, editing, first, last }: CityCardProps) {
  const lang = useLang();
  const loc = useClockLocale();
  const clock = cityClock(city.tz, now);
  if (!clock) return null;
  const { time, period } = clockParts(
    clock.hour,
    clock.minute,
    loc.hour12,
    lang,
  );
  const day = lang(DAY_KEYS[String(clock.dayDiff)] ?? "UI_CLOCK_TODAY");
  const offset = offsetText(clock.diffMinutes);

  return (
    <div
      className="relative mx-[calc(var(--u)*16)] h-[calc(var(--u)*70)] overflow-hidden rounded-[calc(var(--u)*12)]"
      style={{ background: t.card, boxShadow: t.cardShadow }}
    >
      <Tooltip label={`${city.name}, ${city.country}`} asChild>
        <span
          className="absolute inset-y-0 left-0 right-[calc(var(--u)*110)] flex flex-col justify-center gap-[calc(var(--u)*4)] pl-[calc(var(--u)*12)] transition-transform duration-300 ease-out"
          style={{
            transform: editing
              ? `translateX(calc(var(--u) * ${EDIT_SHIFT}))`
              : "translateX(0)",
          }}
        >
          <span
            className="truncate text-[calc(var(--u)*16)] leading-[calc(var(--u)*22)] font-medium"
            style={{ color: t.text }}
          >
            {city.name}
          </span>
          <span
            className="truncate text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]"
            style={{ color: t.muted }}
          >
            {offset ? lang("UI_CLOCK_DAY_OFFSET", day, offset) : day}
          </span>
        </span>
      </Tooltip>
      <span className="absolute inset-y-0 right-[calc(var(--u)*12)] flex items-center">
        {editing ? (
          <span className="flex gap-[calc(var(--u)*6)]">
            <IconButton
              label={lang("UI_CLOCK_MOVE_UP")}
              size={32}
              bg={t.field}
              color={t.text}
              disabled={first}
              onClick={() => moveCity(city.id, -1)}
            >
              <ChevronUp
                className="size-[calc(var(--u)*18)]"
                strokeWidth={2.4}
              />
            </IconButton>
            <IconButton
              label={lang("UI_CLOCK_MOVE_DOWN")}
              size={32}
              bg={t.field}
              color={t.text}
              disabled={last}
              onClick={() => moveCity(city.id, 1)}
            >
              <ChevronDown
                className="size-[calc(var(--u)*18)]"
                strokeWidth={2.4}
              />
            </IconButton>
          </span>
        ) : (
          <span
            className="flex items-center gap-[calc(var(--u)*8)] whitespace-nowrap"
            style={{ color: t.text }}
          >
            <span className="text-[calc(var(--u)*28)] leading-[calc(var(--u)*34)] font-light tabular-nums">
              {time}
            </span>
            {period && (
              <span className="text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]">
                {period}
              </span>
            )}
          </span>
        )}
      </span>
      <div
        className="absolute inset-y-0 left-[calc(var(--u)*10)] flex items-center transition-opacity duration-200"
        style={{
          opacity: editing ? 1 : 0,
          pointerEvents: editing ? "auto" : "none",
        }}
      >
        <IconButton
          label={lang("UI_CLOCK_REMOVE_CITY")}
          size={28}
          bg={t.danger}
          color="#ffffff"
          onClick={() => removeCity(city.id)}
        >
          <Minus className="size-[calc(var(--u)*16)]" strokeWidth={3} />
        </IconButton>
      </div>
    </div>
  );
}

export default memo(CityCard);
