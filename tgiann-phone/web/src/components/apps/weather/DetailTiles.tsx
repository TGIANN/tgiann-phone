import type { ReactNode } from "react";
import {
  faArrowUp,
  faCloudRain,
  faDroplet,
  faEye,
  faSnowflake,
  faSun,
  faTemperatureHalf,
  faWind,
  type IconDefinition,
} from "@fortawesome/free-solid-svg-icons";
import { FaIcon } from "@/components/ui/FaIcon";
import { useLang } from "@/hooks/useLang";
import type { WeatherNow } from "@/components/apps/weather/weatherApi";
import { directionKey, SUNRISE_HOUR, SUNSET_HOUR, weatherDetails, type Level } from "@/components/apps/weather/weatherDetails";
import WeatherCard from "@/components/apps/weather/WeatherCard";

const LEVEL_KEY: Record<Level, string> = { low: "LOW", mid: "MID", high: "HIGH" };

function Tile({ icon, title, value, hint, children }: { icon: IconDefinition; title: string; value: ReactNode; hint: string; children?: ReactNode }) {
  return (
    <WeatherCard icon={icon} title={title} className="min-h-[calc(var(--u)*150)]">
      <span className="pt-[calc(var(--u)*8)] text-[calc(var(--u)*30)] leading-[calc(var(--u)*36)] font-medium tabular-nums">{value}</span>
      {children}
      <span className="mt-auto pt-[calc(var(--u)*8)] text-[calc(var(--u)*13)] leading-[calc(var(--u)*17)] text-[rgba(255,255,255,0.85)]">{hint}</span>
    </WeatherCard>
  );
}

/** Small unit after a big value. */
const Unit = ({ children }: { children: ReactNode }) => <span className="pl-[calc(var(--u)*4)] text-[calc(var(--u)*16)] font-semibold">{children}</span>;

function Compass({ from }: { from: number }) {
  return (
    <span className="relative mt-[calc(var(--u)*6)] flex size-[calc(var(--u)*46)] items-center justify-center self-end rounded-full border-[calc(var(--u)*2)] border-[rgba(255,255,255,0.35)]">
      <span className="flex" style={{ transform: `rotate(${(from + 180) % 360}deg)` }}>
        <FaIcon icon={faArrowUp} className="size-[calc(var(--u)*18)]" />
      </span>
    </span>
  );
}

function UvBar({ uv }: { uv: number }) {
  return (
    <span className="relative mt-[calc(var(--u)*8)] block h-[calc(var(--u)*5)] rounded-full bg-[linear-gradient(90deg,#3ad16b_0%,#f5d327_35%,#f59a27_60%,#ef4b3c_80%,#b34ad8_100%)]">
      <span
        className="absolute top-1/2 size-[calc(var(--u)*9)] rounded-full border-[calc(var(--u)*2)] border-[rgba(8,18,38,0.45)] bg-white"
        style={{ left: `${Math.min(100, (uv / 11) * 100)}%`, transform: "translate(-50%, -50%)" }}
      />
    </span>
  );
}

function SunArc({ hour }: { hour: number }) {
  const progress = Math.min(1, Math.max(0, (hour - SUNRISE_HOUR) / (SUNSET_HOUR - SUNRISE_HOUR)));
  const angle = Math.PI * (1 - progress);
  const x = 50 + 40 * Math.cos(angle);
  const y = 44 - 34 * Math.sin(angle);
  const up = progress > 0 && progress < 1;
  return (
    <svg viewBox="0 0 100 50" className="mt-[calc(var(--u)*6)] h-[calc(var(--u)*34)] w-full text-[rgba(255,255,255,0.35)]" aria-hidden>
      <path d="M10 44 A40 34 0 0 1 90 44" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="3 4" />
      <line x1="4" x2="96" y1="44" y2="44" stroke="currentColor" strokeWidth="1.2" />
      {up && <circle cx={x} cy={y} r="5" fill="currentColor" className="text-[#ffd60a]" />}
    </svg>
  );
}

const time = (hour: number) => `${String(hour).padStart(2, "0")}:00`;

/** Two column grid of today's details: feels like, wind, humidity, precipitation, UV, visibility, sun. */
export default function DetailTiles({ weather }: { weather: WeatherNow }) {
  const t = useLang();
  const d = weatherDetails(weather);
  const imperial = weather.unit === "F";
  const hour = weather.hour + weather.minute / 60;
  const beforeSunset = hour >= SUNRISE_HOUR && hour < SUNSET_HOUR;
  return (
    <div className="grid grid-cols-2 gap-[calc(var(--u)*12)]">
      <Tile icon={faTemperatureHalf} title={t("UI_WEATHER_FEELS_LIKE")} value={`${d.feels}°`} hint={t(`UI_WEATHER_FEELS_${d.feelsWhy.toUpperCase()}`)} />
      <Tile icon={faWind} title={t("UI_WEATHER_WIND")} value={<>{d.wind}<Unit>{t(imperial ? "UI_WEATHER_MPH" : "UI_WEATHER_KMH")}</Unit></>} hint={t("UI_WEATHER_WIND_FROM", t(directionKey(d.windFrom)))}>
        <Compass from={d.windFrom} />
      </Tile>
      <Tile icon={faDroplet} title={t("UI_WEATHER_HUMIDITY")} value={t("UI_WEATHER_PERCENT", d.humidity)} hint={t(`UI_WEATHER_HUMIDITY_${LEVEL_KEY[d.humidityLevel]}`)} />
      <Tile
        icon={d.snowing ? faSnowflake : faCloudRain}
        title={t("UI_WEATHER_PRECIP")}
        value={<>{d.precipitation}<Unit>{t("UI_WEATHER_MM")}</Unit></>}
        hint={t(d.precipitation > 0 ? "UI_WEATHER_PRECIP_NOW" : "UI_WEATHER_PRECIP_NONE")}
      />
      <Tile icon={faSun} title={t("UI_WEATHER_UV")} value={d.uv} hint={t(`UI_WEATHER_UV_${LEVEL_KEY[d.uvLevel]}`)}>
        <UvBar uv={d.uv} />
      </Tile>
      <Tile icon={faEye} title={t("UI_WEATHER_VISIBILITY")} value={<>{d.visibility}<Unit>{t(imperial ? "UI_WEATHER_MI" : "UI_WEATHER_KM")}</Unit></>} hint={t(`UI_WEATHER_VISIBILITY_${LEVEL_KEY[d.visibilityLevel]}`)} />
      <div className="col-span-2">
        <Tile
          icon={faSun}
          title={t(beforeSunset ? "UI_WEATHER_SUNSET" : "UI_WEATHER_SUNRISE")}
          value={time(beforeSunset ? SUNSET_HOUR : SUNRISE_HOUR)}
          hint={t(beforeSunset ? "UI_WEATHER_SUNRISE_AT" : "UI_WEATHER_SUNSET_AT", time(beforeSunset ? SUNRISE_HOUR : SUNSET_HOUR))}
        >
          <SunArc hour={hour} />
        </Tile>
      </div>
    </div>
  );
}
