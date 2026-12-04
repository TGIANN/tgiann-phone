import { faLocationArrow } from "@fortawesome/free-solid-svg-icons";
import { FaIcon } from "@/components/ui/FaIcon";
import { useLang } from "@/hooks/useLang";
import { conditionKey, weatherModel } from "@/components/home/widgets/weatherModel";
import type { WeatherNow } from "@/components/apps/weather/weatherApi";

/** The city, the big temperature, the condition and today's high and low. */
export default function WeatherHero({ weather }: { weather: WeatherNow }) {
  const t = useLang();
  const model = weatherModel(weather);
  return (
    <div className="flex flex-col items-center pt-[calc(var(--u)*10)] pb-[calc(var(--u)*18)] text-center text-white [text-shadow:0_calc(var(--u)*1)_calc(var(--u)*4)_rgba(0,0,0,0.12)]">
      <span className="flex items-center gap-[calc(var(--u)*5)] text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)] font-semibold tracking-[0.04em] uppercase opacity-80">
        <FaIcon icon={faLocationArrow} className="size-[calc(var(--u)*10)]" />
        {t("UI_WEATHER_MY_LOCATION")}
      </span>
      <span className="max-w-full truncate px-[calc(var(--u)*20)] text-[calc(var(--u)*32)] leading-[calc(var(--u)*40)] font-medium">{t("UI_WIDGET_WEATHER_CITY")}</span>
      <span className="pl-[calc(var(--u)*18)] text-[calc(var(--u)*96)] leading-[calc(var(--u)*100)] font-extralight tabular-nums">{weather.temperature}°</span>
      <span className="text-[calc(var(--u)*20)] leading-[calc(var(--u)*26)] font-medium opacity-90">{t(conditionKey(weather.weather, weather.hour))}</span>
      <span className="text-[calc(var(--u)*20)] leading-[calc(var(--u)*26)] font-medium tabular-nums">{t("UI_WIDGET_WEATHER_HIGH_LOW", model.high, model.low)}</span>
    </div>
  );
}
