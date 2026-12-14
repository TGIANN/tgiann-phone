import { fetchNui } from "@/lib/nui";
import type { HomeWeather } from "@/store/homeWidgetsSlice";

/** Lua `weatherGet`: the home widget weather plus the live wind, rain and snow. */
export interface WeatherNow extends HomeWeather {
  /** Meters per second. */
  windSpeed: number;
  /** Compass degrees the wind blows from. */
  windFrom: number;
  /** 0-1 game rain / snow level. */
  rain: number;
  snow: number;
}

const MOCK: WeatherNow = { weather: "clouds", temperature: 24, unit: "C", hour: 14, minute: 20, windSpeed: 4.6, windFrom: 225, rain: 0, snow: 0 };

export const weatherApi = {
  get: () => fetchNui<WeatherNow | false>("weatherGet", {}, { mockData: __PHONE_MOCK__ ? MOCK : undefined, mockDelay: 150 }).catch(() => false as const),
};
