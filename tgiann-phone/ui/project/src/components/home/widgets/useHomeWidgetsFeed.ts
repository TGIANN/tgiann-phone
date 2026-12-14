import { useNuiEvent } from "fivem-nui-react";
import { useAppDispatch } from "@/app/hooks";
import { setHomeWeather, type HomeWeather } from "@/store/homeWidgetsSlice";
import { MOCK_HOME_WEATHER } from "@/dev/homeWidgetsDev";

const clampInt = (value: unknown, max: number) => {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) ? Math.min(max, Math.max(0, n)) : 0;
};

/** Listens for the Lua `homeWeather` push (phone open + every 30 s while open). */
export function useHomeWidgetsFeed() {
  const dispatch = useAppDispatch();

  useNuiEvent<HomeWeather>(
    "homeWeather",
    (data) => {
      if (!data || typeof data.weather !== "string") return;
      const temperature = Number(data.temperature);
      dispatch(
        setHomeWeather({
          data: {
            weather: data.weather.toLowerCase(),
            temperature: Number.isFinite(temperature) ? Math.round(temperature) : 0,
            unit: data.unit === "F" ? "F" : "C",
            hour: clampInt(data.hour, 23),
            minute: clampInt(data.minute, 59),
          },
          at: performance.now(),
        })
      );
    },
    { mockData: MOCK_HOME_WEATHER, mockDelay: 0 }
  );
}
