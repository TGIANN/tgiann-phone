import {
  Cloud,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSnow,
  CloudSun,
  Cloudy,
  Ghost,
  Haze,
  Moon,
  Snowflake,
  Sun,
  type LucideIcon,
} from "lucide-react";
import type { HomeWeather } from "@/store/homeWidgetsSlice";

export type Sky = "clear" | "cloudy" | "overcast" | "fog" | "rain" | "storm" | "snow" | "spooky";

interface WeatherKind {
  sky: Sky;
  /** Day/night temperature swing in °C around the daily mean (mirrors client/homeWidgets.lua). */
  swing: number;
  day: LucideIcon;
  night: LucideIcon;
}

const KINDS: Record<string, WeatherKind> = {
  extrasunny: { sky: "clear", swing: 7, day: Sun, night: Moon },
  clear: { sky: "clear", swing: 6, day: Sun, night: Moon },
  neutral: { sky: "cloudy", swing: 5, day: CloudSun, night: CloudMoon },
  clouds: { sky: "cloudy", swing: 4, day: CloudSun, night: CloudMoon },
  clearing: { sky: "cloudy", swing: 4, day: CloudSun, night: CloudMoon },
  overcast: { sky: "overcast", swing: 3, day: Cloudy, night: Cloudy },
  smog: { sky: "fog", swing: 4, day: Haze, night: Haze },
  foggy: { sky: "fog", swing: 3, day: CloudFog, night: CloudFog },
  rain: { sky: "rain", swing: 2, day: CloudRain, night: CloudRain },
  thunder: { sky: "storm", swing: 2, day: CloudLightning, night: CloudLightning },
  rain_halloween: { sky: "storm", swing: 2, day: CloudRain, night: CloudRain },
  halloween: { sky: "spooky", swing: 4, day: Ghost, night: Ghost },
  snowlight: { sky: "snow", swing: 3, day: CloudSnow, night: CloudSnow },
  snow: { sky: "snow", swing: 2, day: Snowflake, night: Snowflake },
  xmas: { sky: "snow", swing: 2, day: Snowflake, night: Snowflake },
  snow_halloween: { sky: "snow", swing: 2, day: CloudSnow, night: CloudSnow },
  blizzard: { sky: "snow", swing: 1, day: Snowflake, night: Snowflake },
};

const FALLBACK: WeatherKind = { sky: "cloudy", swing: 4, day: Cloud, night: Cloud };

const SKIES: Record<Sky, { day: string; night: string }> = {
  clear: { day: "linear-gradient(180deg, #2a78d2 0%, #69b0ec 100%)", night: "linear-gradient(180deg, #081130 0%, #22386a 100%)" },
  cloudy: { day: "linear-gradient(180deg, #41709f 0%, #7c9dbd 100%)", night: "linear-gradient(180deg, #121a2e 0%, #313e58 100%)" },
  overcast: { day: "linear-gradient(180deg, #677382 0%, #98a2ad 100%)", night: "linear-gradient(180deg, #23282f 0%, #424953 100%)" },
  fog: { day: "linear-gradient(180deg, #7c858f 0%, #adb4ba 100%)", night: "linear-gradient(180deg, #262a31 0%, #4a5058 100%)" },
  rain: { day: "linear-gradient(180deg, #46566a 0%, #718599 100%)", night: "linear-gradient(180deg, #181f2c 0%, #333e4d 100%)" },
  storm: { day: "linear-gradient(180deg, #1c2029 0%, #3b4251 100%)", night: "linear-gradient(180deg, #0e1117 0%, #2a303b 100%)" },
  snow: { day: "linear-gradient(180deg, #5b7ca2 0%, #98afc8 100%)", night: "linear-gradient(180deg, #1d2a3f 0%, #40516a 100%)" },
  spooky: { day: "linear-gradient(180deg, #2a0f14 0%, #5c1f26 100%)", night: "linear-gradient(180deg, #1a080c 0%, #45161c 100%)" },
};

/** Sky family of a weather type (clear, cloudy, rain...). */
export const skyOf = (weather: string): Sky => kindOf(weather).sky;

/** Sky gradient shown before the first payload lands. */
export const LOADING_SKY = SKIES.cloudy.day;

/** Warmest game hour of the day curve (coldest is 12 hours later). */
const PEAK_HOUR = 15;

export const kindOf = (weather: string): WeatherKind => KINDS[weather] ?? FALLBACK;

export const isDayHour = (hour: number) => hour >= 6 && hour < 20;

export const skyGradient = (weather: string, hour: number) => SKIES[kindOf(weather).sky][isDayHour(hour) ? "day" : "night"];

/** Top color (hex) of the sky gradient, for the scroll edge under the status bar. */
export const skyTop = (weather: string, hour: number) => /#[0-9a-f]{6}/i.exec(skyGradient(weather, hour))?.[0] ?? "#41709f";

export const weatherGlyph = (weather: string, hour: number) => {
  const kind = kindOf(weather);
  return isDayHour(hour) ? kind.day : kind.night;
};

/** Lang key of the condition name; sunny skies read "Clear" at night. */
export const conditionKey = (weather: string, hour: number) => {
  const name = KINDS[weather] ? weather : "clouds";
  return name === "extrasunny" && !isDayHour(hour) ? "UI_WEATHER_CLEAR" : `UI_WEATHER_${name.toUpperCase()}`;
};

const curve = (hourFloat: number) => Math.cos(((hourFloat - PEAK_HOUR) / 24) * 2 * Math.PI);

/** Same day curve the Lua side uses: temperature(h) = mean + swing * cos((h - 15) / 24 * 2π). */
export function weatherModel(w: HomeWeather) {
  const swing = kindOf(w.weather).swing * (w.unit === "F" ? 1.8 : 1);
  const mean = w.temperature - swing * curve(w.hour + w.minute / 60);
  const at = (hourFloat: number) => Math.round(mean + swing * curve(hourFloat));
  return {
    high: Math.round(mean + swing),
    low: Math.round(mean - swing),
    /** Temperature at any hour of the day (0-24). */
    at,
    /** Next `count` whole hours after the current one. */
    nextHours: (count: number) =>
      Array.from({ length: count }, (_, i) => {
        const hour = (w.hour + i + 1) % 24;
        return { hour, temperature: at(hour) };
      }),
  };
}
