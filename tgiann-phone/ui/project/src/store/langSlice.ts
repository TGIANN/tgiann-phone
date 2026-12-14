import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export interface LangState {
  current: string | null;
  dict: Record<string, string>;
  /** Language codes the script ships (config.langs keys). */
  available: string[];
}

const initialState: LangState = {
  current: null,
  dict: {},
  available: [],
};

const slice = createSlice({
  name: "lang",
  initialState,
  reducers: {
    setLang: (
      s,
      a: PayloadAction<{
        dict: Record<string, string>;
        currentLang?: string | null;
      }>
    ) => {
      s.dict = a.payload.dict || {};
      if (a.payload.currentLang !== undefined) s.current = a.payload.currentLang;
    },
    setAvailableLanguages: (s, a: PayloadAction<string[]>) => {
      if (Array.isArray(a.payload) && a.payload.length) s.available = a.payload;
    },
  },
});

export const { setLang, setAvailableLanguages } = slice.actions;
export default slice.reducer;
