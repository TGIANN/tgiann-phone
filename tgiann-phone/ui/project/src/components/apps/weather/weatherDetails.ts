import { isDayHour, skyOf, type Sky } from "@/components/home/widgets/weatherModel";
import type { WeatherNow } from "@/components/apps/weather/weatherApi";

/* Detail tile values the game does not give: humidity, visibility and UV come from the sky type and the hour,
   feels like from the temperature, humidity and wind. Wind, rain and snow are the game's own numbers. */

const HUMIDITY: Record<Sky, number> = { clear: 38, cloudy: 52, overcast: 64, fog: 93, rain: 88, storm: 91, snow: 80, spooky: 76 };
/** Kilometers. */
const VISIBILITY: Record<Sky, number> = { clear: 16, cloudy: 14, overcast: 11, fog: 0.8, rain: 6, storm: 4, snow: 3, spooky: 2 };
const UV_PEAK: Record<Sky, number> = { clear: 9, cloudy: 6, overcast: 3, fog: 2, rain: 1, storm: 1, snow: 2, spooky: 1 };

export const SUNRISE_HOUR = 6;
export const SUNSET_HOUR = 20;

export type Level = "low" | "mid" | "high";

export function weatherDetails(w: WeatherNow) {
  const sky = skyOf(w.weather);
  const hour = w.hour + w.minute / 60;
  const imperial = w.unit === "F";
  const humidity = Math.min(98, HUMIDITY[sky] + (isDayHour(w.hour) ? 0 : 12));
  const windKmh = w.windSpeed * 3.6;
  const celsius = imperial ? ((w.temperature - 32) * 5) / 9 : w.temperature;
  const warmer = celsius >= 24 && humidity >= 55 ? Math.round((humidity - 50) / 12) : 0;
  const colder = celsius <= 16 ? Math.round(windKmh / 9) : 0;
  const feelsC = celsius + warmer - colder;
  const sun = isDayHour(w.hour) ? Math.sin((Math.PI * (hour - SUNRISE_HOUR)) / (SUNSET_HOUR - SUNRISE_HOUR)) : 0;
  const uv = Math.max(0, Math.round(UV_PEAK[sky] * sun));
  const visibilityKm = VISIBILITY[w.weather === "blizzard" ? "fog" : sky];
  const precipitation = Math.max(w.rain, w.snow);

  return {
    feels: Math.round(imperial ? (feelsC * 9) / 5 + 32 : feelsC),
    feelsWhy: warmer > 0 ? ("warmer" as const) : colder > 0 ? ("colder" as const) : ("same" as const),
    humidity,
    humidityLevel: (humidity < 40 ? "low" : humidity < 70 ? "mid" : "high") as Level,
    wind: Math.round(imperial ? w.windSpeed * 2.237 : windKmh),
    windFrom: w.windFrom,
    uv,
    uvLevel: (uv <= 2 ? "low" : uv <= 5 ? "mid" : "high") as Level,
    visibility: Math.round((imperial ? visibilityKm * 0.621 : visibilityKm) * 10) / 10,
    visibilityLevel: (visibilityKm < 2 ? "low" : visibilityKm < 10 ? "mid" : "high") as Level,
    /** Millimeters over the last hour from the game's rain or snow level. */
    precipitation: Math.round(precipitation * 120) / 10,
    snowing: w.snow > w.rain,
  };
}

const DIRECTIONS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];

/** Lang key of the compass direction the wind comes from. */
export const directionKey = (degrees: number) => `UI_WEATHER_DIR_${DIRECTIONS[Math.round((((degrees % 360) + 360) % 360) / 45) % 8]}`;
