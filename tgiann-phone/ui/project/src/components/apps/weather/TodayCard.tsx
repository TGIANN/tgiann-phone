import { faClock } from "@fortawesome/free-solid-svg-icons";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import { conditionKey, weatherModel } from "@/components/home/widgets/weatherModel";
import type { WeatherNow } from "@/components/apps/weather/weatherApi";
import WeatherCard from "@/components/apps/weather/WeatherCard";
import WeatherIcon from "@/components/apps/weather/WeatherIcon";

const STEP = 3;
const SLOTS = Array.from({ length: 24 / STEP }, (_, i) => i * STEP);

/** Today in eight 3 hour columns on one line (no sideways scroll), the current one marked "Now", past ones dimmed. */
export default function TodayCard({ weather }: { weather: WeatherNow }) {
  const t = useLang();
  const model = weatherModel(weather);
  const current = Math.floor(weather.hour / STEP) * STEP;
  return (
    <WeatherCard icon={faClock} title={t("UI_WEATHER_TODAY")}>
      <p className="pt-[calc(var(--u)*8)] pb-[calc(var(--u)*12)] text-[calc(var(--u)*14)] leading-[calc(var(--u)*19)]">
        {t("UI_WEATHER_TODAY_SUMMARY", t(conditionKey(weather.weather, weather.hour)), model.high, model.low)}
      </p>
      <div className="flex justify-between border-t border-[rgba(255,255,255,0.18)] pt-[calc(var(--u)*12)]">
        {SLOTS.map((hour) => {
          const now = hour === current;
          return (
            <div key={hour} className={cn("flex w-[calc(var(--u)*36)] flex-col items-center gap-[calc(var(--u)*10)]", hour < current && "opacity-55")}>
              <span className="text-[calc(var(--u)*13)] leading-[calc(var(--u)*16)] font-semibold">{now ? t("UI_WIDGET_WEATHER_NOW") : String(hour).padStart(2, "0")}</span>
              <WeatherIcon weather={weather.weather} hour={now ? weather.hour : hour} className="size-[calc(var(--u)*20)]" />
              <span className="text-[calc(var(--u)*16)] leading-[calc(var(--u)*20)] font-semibold tabular-nums">{now ? weather.temperature : model.at(hour)}°</span>
            </div>
          );
        })}
      </div>
    </WeatherCard>
  );
}
