import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type TemperatureUnit = "C" | "F";

/** Lua `homeWeather` payload: current game weather and game clock. */
export interface HomeWeather {
  /** Lowercase GTA weather type (clear, extrasunny, rain...). */
  weather: string;
  temperature: number;
  unit: TemperatureUnit;
  hour: number;
  minute: number;
}

interface HomeWidgetsState {
  weather: HomeWeather | null;
  /** performance.now() when the last payload landed; the game clock ticks locally from here. */
  syncedAt: number;
}

const initialState: HomeWidgetsState = { weather: null, syncedAt: 0 };

const slice = createSlice({
  name: "homeWidgets",
  initialState,
  reducers: {
    setHomeWeather: (s, a: PayloadAction<{ data: HomeWeather; at: number }>) => {
      s.weather = a.payload.data;
      s.syncedAt = a.payload.at;
    },
  },
});

export const { setHomeWeather } = slice.actions;
export default slice.reducer;
