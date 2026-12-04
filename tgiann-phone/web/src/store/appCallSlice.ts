import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

/** A call running in another resource's phone app (WhatsUp of tgiann-phone-apps...): the pulse shows it like the phone's own calls. */
export interface AppCallView {
  app: string;
  id: string | number;
  name: string;
  avatarUrl?: string;
  status: "ringing" | "active";
  direction: "incoming" | "outgoing";
  /** Local epoch ms the call was answered, null while it rings. */
  since: number | null;
  muted: boolean;
  speaker: boolean;
  /** The app shows its call minimized: the pulse carries it even with the app in front. */
  minimized: boolean;
}

interface AppCallState {
  call: AppCallView | null;
}

const initialState: AppCallState = { call: null };

const slice = createSlice({
  name: "appCall",
  initialState,
  reducers: {
    setAppCall: (s, a: PayloadAction<AppCallView | null>) => {
      s.call = a.payload;
    },
  },
});

export const { setAppCall } = slice.actions;
export default slice.reducer;
