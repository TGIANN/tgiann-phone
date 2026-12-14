import type { AppDispatch } from "@/app/store";
import { setHomeWeather, type HomeWeather } from "@/store/homeWidgetsSlice";

/** Browser-mode weather samples: one per sky gradient, day and night. Undefined in production builds. */
const SAMPLES: HomeWeather[] = [
  { weather: "extrasunny", temperature: 35, unit: "C", hour: 14, minute: 20 },
  { weather: "clear", temperature: 20, unit: "C", hour: 23, minute: 5 },
  { weather: "clouds", temperature: 26, unit: "C", hour: 10, minute: 40 },
  { weather: "overcast", temperature: 19, unit: "C", hour: 17, minute: 15 },
  { weather: "rain", temperature: 14, unit: "C", hour: 8, minute: 30 },
  { weather: "thunder", temperature: 13, unit: "C", hour: 21, minute: 50 },
  { weather: "foggy", temperature: 13, unit: "C", hour: 6, minute: 10 },
  { weather: "snow", temperature: -1, unit: "C", hour: 12, minute: 0 },
  { weather: "blizzard", temperature: 18, unit: "F", hour: 2, minute: 45 },
  { weather: "halloween", temperature: 9, unit: "C", hour: 0, minute: 30 },
];

export const MOCK_HOME_WEATHER: HomeWeather | undefined = __PHONE_MOCK__ ? SAMPLES[0] : undefined;

let sampleIndex = 0;

/** Dev panel button: applies the next sample as if Lua pushed it. */
export const HOME_WIDGET_DEV_ACTIONS: { label: string; run: (dispatch: AppDispatch) => void }[] = [
  {
    label: "Cycle weather",
    run: (dispatch) => {
      sampleIndex = (sampleIndex + 1) % SAMPLES.length;
      dispatch(setHomeWeather({ data: SAMPLES[sampleIndex], at: performance.now() }));
    },
  },
];
