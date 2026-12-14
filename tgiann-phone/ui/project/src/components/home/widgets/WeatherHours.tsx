import { useLang } from "@/hooks/useLang";
import type { HomeWeather } from "@/store/homeWidgetsSlice";
import { weatherModel } from "@/components/home/widgets/weatherModel";
import WeatherGlyph from "@/components/home/widgets/WeatherGlyph";

const SLOTS = 5;

/** Medium weather: "Now" + the next hours on the same deterministic day curve. */
export default function WeatherHours({ weather }: { weather: HomeWeather }) {
  const t = useLang();
  const slots = [{ hour: weather.hour, temperature: weather.temperature, now: true }, ...weatherModel(weather).nextHours(SLOTS - 1).map((slot) => ({ ...slot, now: false }))];

  return (
    <div className="flex min-w-0 flex-1 items-center justify-between self-center">
      {slots.map((slot) => (
        <div key={slot.hour} className="flex w-[calc(var(--u)*34)] flex-col items-center gap-[calc(var(--u)*8)]">
          <span className="text-[calc(var(--u)*12)] leading-[calc(var(--u)*14)] font-semibold" style={{ color: "rgba(255,255,255,0.85)" }}>
            {slot.now ? t("UI_WIDGET_WEATHER_NOW") : String(slot.hour).padStart(2, "0")}
          </span>
          <WeatherGlyph weather={weather.weather} hour={slot.hour} className="size-[calc(var(--u)*18)]" />
          <span className="text-[calc(var(--u)*14)] leading-[calc(var(--u)*16)] font-semibold tabular-nums">{slot.temperature}°</span>
        </div>
      ))}
    </div>
  );
}
