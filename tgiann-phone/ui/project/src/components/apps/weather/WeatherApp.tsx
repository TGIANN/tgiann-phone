import { useEffect, useState } from "react";
import VirtualList from "@/components/VirtualList";
import { useLang } from "@/hooks/useLang";
import { ScrollEdgeHeader } from "@/components/ScrollEdge";
import { useScrollEdge } from "@/components/useScrollEdge";
import { LOADING_SKY, skyGradient, skyTop } from "@/components/home/widgets/weatherModel";
import { weatherApi, type WeatherNow } from "@/components/apps/weather/weatherApi";
import WeatherHero from "@/components/apps/weather/WeatherHero";
import TodayCard from "@/components/apps/weather/TodayCard";
import DetailTiles from "@/components/apps/weather/DetailTiles";

const REFRESH_MS = 15000;
const SECTIONS = ["hero", "today", "details"] as const;

/** Weather: today's game weather over a sky that follows the weather and the hour. */
export default function WeatherApp() {
  const [weather, setWeather] = useState<WeatherNow | null>(null);
  const edge = useScrollEdge();
  const t = useLang();

  useEffect(() => {
    let alive = true;
    const load = () => void weatherApi.get().then((w) => alive && w && setWeather(w));
    load();
    const timer = window.setInterval(load, REFRESH_MS);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: weather ? skyGradient(weather.weather, weather.hour) : LOADING_SKY }}>
      {weather ? (
        <VirtualList
          items={[...SECTIONS]}
          estimateSize={260}
          gap={12}
          paddingStart={56}
          paddingEnd={40}
          getItemKey={(s) => s}
          onScroll={edge.onScroll}
          renderItem={(section) =>
            section === "hero" ? <WeatherHero weather={weather} /> : section === "today" ? <TodayCard weather={weather} /> : <DetailTiles weather={weather} />
          }
          className="absolute inset-0 px-[calc(var(--u)*16)]"
        />
      ) : null}
      {weather ? (
        <ScrollEdgeHeader dimRef={edge.dimRef} titleRef={edge.titleRef} bg={skyTop(weather.weather, weather.hour)} color="#ffffff" title={`${t("UI_WIDGET_WEATHER_CITY")} · ${weather.temperature}°`} />
      ) : (
        <div className="flex animate-pulse flex-col items-center gap-[calc(var(--u)*12)] pt-[calc(var(--u)*90)]">
          <span className="h-[calc(var(--u)*28)] w-[calc(var(--u)*180)] rounded-full bg-[rgba(255,255,255,0.25)]" />
          <span className="h-[calc(var(--u)*84)] w-[calc(var(--u)*130)] rounded-[calc(var(--u)*20)] bg-[rgba(255,255,255,0.25)]" />
          <span className="h-[calc(var(--u)*18)] w-[calc(var(--u)*120)] rounded-full bg-[rgba(255,255,255,0.25)]" />
        </div>
      )}
    </div>
  );
}
