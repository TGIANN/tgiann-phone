import { faGlobe } from "@fortawesome/free-solid-svg-icons";
import { useLang } from "@/hooks/useLang";
import { FaIcon } from "@/components/ui/FaIcon";
import { useClockStore } from "@/components/apps/clock/clockStore";
import { clockParts, useClockLocale } from "@/components/apps/clock/clockFormat";
import { CITY_BY_ID } from "@/components/apps/clock/world/cities";
import { cityClock, offsetText } from "@/components/apps/clock/world/cityTime";
import { useNowMinute } from "@/components/home/widgets/calendarModel";
import { InlineShell, RectShell } from "@/components/lock/widgets/LockWidgetShell";
import { AnalogDial } from "@/components/lock/widgets/WidgetDials";
import type { LockWidgetProps } from "@/components/lock/widgets/lockWidgetTypes";

/** Time in the first city saved in the Clock app's World Clock (local time when none is saved). */
export default function WorldClockLockWidget({ size }: LockWidgetProps) {
  const lang = useLang();
  const loc = useClockLocale();
  const now = useNowMinute();
  const cityId = useClockStore((s) => s.cities[0]);
  const city = cityId ? CITY_BY_ID.get(cityId) : undefined;
  const local = new Date(now);
  const wall = (city ? cityClock(city.tz, now) : null) ?? { hour: local.getHours(), minute: local.getMinutes(), diffMinutes: 0 };
  const parts = clockParts(wall.hour, wall.minute, loc.hour12, lang);
  const short = city ? city.name.slice(0, 3).toUpperCase() : "LS";

  if (size === "circle") return <AnalogDial hour={wall.hour} minute={wall.minute} label={short} />;
  if (size === "inline") return <InlineShell icon={<FaIcon icon={faGlobe} className="size-[calc(var(--u)*14)]" />} text={`${short} ${parts.time}`} />;
  return (
    <RectShell
      icon={<FaIcon icon={faGlobe} className="size-[calc(var(--u)*13)]" />}
      title={city ? city.name : lang("UI_LOCKW_WORLD")}
      value={`${parts.time}${parts.period ? ` ${parts.period}` : ""}`}
      sub={city ? offsetText(wall.diffMinutes) || lang("UI_LOCKW_SAME_TIME") : lang("UI_LOCKW_NO_CITY")}
    />
  );
}
