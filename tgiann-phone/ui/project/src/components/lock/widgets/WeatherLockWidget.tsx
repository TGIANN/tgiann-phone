import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { conditionKey, weatherModel } from "@/components/home/widgets/weatherModel";
import WeatherGlyph from "@/components/home/widgets/WeatherGlyph";
import { InlineShell, RectShell } from "@/components/lock/widgets/LockWidgetShell";
import { GaugeDial } from "@/components/lock/widgets/WidgetDials";
import type { LockWidgetProps } from "@/components/lock/widgets/lockWidgetTypes";

/** Game weather from the home widget feed: the circle is a temperature gauge between today's low and high, the
 *  rectangle reads condition, temperature and high / low. */
export default function WeatherLockWidget({ size }: LockWidgetProps) {
  const lang = useLang();
  const weather = useAppSelector((s) => s.homeWidgets.weather);
  const model = weather ? weatherModel(weather) : null;
  const temp = weather ? `${weather.temperature}°` : "--°";

  if (size === "inline") return <InlineShell icon={weather ? <WeatherGlyph weather={weather.weather} hour={weather.hour} className="size-[calc(var(--u)*16)]" /> : null} text={temp} />;
  if (size === "circle") {
    const span = model ? model.high - model.low : 0;
    const value = model && weather && span > 0 ? (weather.temperature - model.low) / span : 0.5;
    return <GaugeDial value={value} center={temp} low={model ? `${model.low}` : ""} high={model ? `${model.high}` : ""} />;
  }
  return (
    <RectShell
      icon={weather ? <WeatherGlyph weather={weather.weather} hour={weather.hour} className="size-[calc(var(--u)*15)]" /> : null}
      title={weather ? lang(conditionKey(weather.weather, weather.hour)) : lang("UI_LOCKW_WEATHER")}
      value={temp}
      sub={model ? lang("UI_WIDGET_WEATHER_HIGH_LOW", model.high, model.low) : undefined}
    />
  );
}
