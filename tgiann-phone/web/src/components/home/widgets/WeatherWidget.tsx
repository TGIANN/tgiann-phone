import { Navigation } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import type { WidgetProps } from "@/lib/widgets";
import { cn } from "@/lib/utils";
import { LOADING_SKY, conditionKey, skyGradient, weatherModel } from "@/components/home/widgets/weatherModel";
import WeatherGlyph from "@/components/home/widgets/WeatherGlyph";
import WeatherHours from "@/components/home/widgets/WeatherHours";

/** Live game weather: small = current conditions, medium adds the next hours. */
export default function WeatherWidget({ size, editing }: WidgetProps) {
  const t = useLang();
  const weather = useAppSelector((s) => s.homeWidgets.weather);
  const medium = size !== "small";

  if (!weather) return <WeatherSkeleton medium={medium} />;

  const model = weatherModel(weather);

  return (
    <div
      className={cn("flex size-full gap-[calc(var(--u)*10)] p-[calc(var(--u)*16)] text-white select-none", editing && "pointer-events-none")}
      style={{ background: skyGradient(weather.weather, weather.hour) }}
    >
      <div className={cn("flex min-w-0 flex-col", medium ? "w-[calc(var(--u)*128)] shrink-0" : "flex-1")}>
        <div className="flex min-w-0 items-center gap-[calc(var(--u)*4)]">
          <span className="truncate text-[calc(var(--u)*15)] leading-[calc(var(--u)*19)] font-semibold">{t("UI_WIDGET_WEATHER_CITY")}</span>
          <Navigation className="size-[calc(var(--u)*10)] shrink-0" fill="currentColor" strokeWidth={0} />
        </div>
        <span className="text-[calc(var(--u)*44)] leading-[calc(var(--u)*50)] font-light tabular-nums">{weather.temperature}°</span>
        <div className="flex-1" />
        <WeatherGlyph weather={weather.weather} hour={weather.hour} className="mb-[calc(var(--u)*3)] size-[calc(var(--u)*16)] shrink-0" />
        <span className="truncate text-[calc(var(--u)*13)] leading-[calc(var(--u)*16)] font-semibold">{t(conditionKey(weather.weather, weather.hour))}</span>
        <span className="truncate text-[calc(var(--u)*13)] leading-[calc(var(--u)*16)] font-semibold">{t("UI_WIDGET_WEATHER_HIGH_LOW", model.high, model.low)}</span>
      </div>
      {medium && <WeatherHours weather={weather} />}
    </div>
  );
}

function WeatherSkeleton({ medium }: { medium: boolean }) {
  const bar = "rounded-full bg-[rgba(255,255,255,0.28)]";
  return (
    <div className="flex size-full animate-pulse gap-[calc(var(--u)*10)] p-[calc(var(--u)*16)]" style={{ background: LOADING_SKY }}>
      <div className={cn("flex flex-col", medium ? "w-[calc(var(--u)*128)]" : "flex-1")}>
        <span className={cn(bar, "h-[calc(var(--u)*13)] w-[calc(var(--u)*82)]")} />
        <span className={cn(bar, "mt-[calc(var(--u)*12)] h-[calc(var(--u)*34)] w-[calc(var(--u)*56)]")} />
        <div className="flex-1" />
        <span className={cn(bar, "h-[calc(var(--u)*11)] w-[calc(var(--u)*70)]")} />
        <span className={cn(bar, "mt-[calc(var(--u)*6)] h-[calc(var(--u)*11)] w-[calc(var(--u)*90)]")} />
      </div>
      {medium && (
        <div className="flex flex-1 items-center justify-between">
          {Array.from({ length: 5 }, (_, i) => (
            <span key={i} className={cn(bar, "h-[calc(var(--u)*62)] w-[calc(var(--u)*24)]")} />
          ))}
        </div>
      )}
    </div>
  );
}
