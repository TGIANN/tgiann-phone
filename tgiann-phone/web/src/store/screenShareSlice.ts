import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

/** A nearby phone this player is watching (server says who stands close enough). */
export interface WatchedScreen {
  owner: number;
  name: string;
  /** The owner's frame tint, "" = natural. */
  frame: string;
}

interface ScreenShareState {
  tgiPanelOpen: boolean;
  /** Show phone nearby is on for our phone. */
  sharing: boolean;
  /** Server ids of the players watching us. */
  viewers: number[];
  watching: WatchedScreen[];
}

const initialState: ScreenShareState = { tgiPanelOpen: false, sharing: false, viewers: [], watching: [] };

const screenShareSlice = createSlice({
  name: "screenShare",
  initialState,
  reducers: {
    setTgiPanelOpen: (s, a: PayloadAction<boolean>) => {
      s.tgiPanelOpen = a.payload;
    },
    setSharing: (s, a: PayloadAction<{ on: boolean; viewers: number[] }>) => {
      s.sharing = a.payload.on;
      s.viewers = a.payload.on ? a.payload.viewers : [];
    },
    addWatched: (s, a: PayloadAction<WatchedScreen>) => {
      s.watching = [...s.watching.filter((w) => w.owner !== a.payload.owner), a.payload];
    },
    removeWatched: (s, a: PayloadAction<number>) => {
      s.watching = s.watching.filter((w) => w.owner !== a.payload);
    },
  },
});

export const { setTgiPanelOpen, setSharing, addWatched, removeWatched } = screenShareSlice.actions;
export default screenShareSlice.reducer;
