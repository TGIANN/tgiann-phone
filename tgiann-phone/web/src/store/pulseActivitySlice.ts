import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

/** photo/video = the captured file on its way to storage, voice = a memo recording (then its upload). */
export type PulseActivityKind = "photo" | "video" | "voice";
export type PulseActivityStatus = "active" | "done" | "failed";

/** Background work the TGI Pulse keeps showing after its screen closed. */
export interface PulseActivity {
  id: number;
  kind: PulseActivityKind;
  status: PulseActivityStatus;
  /** 0..1, null while the size of the job is unknown (indeterminate ring). */
  progress: number | null;
  /** Screen that owns the job: the pill stays hidden while that app is in front (it shows its own state). */
  app: string;
}

interface PulseActivityState {
  items: PulseActivity[];
}

const initialState: PulseActivityState = { items: [] };

let nextId = 1;

const slice = createSlice({
  name: "pulseActivity",
  initialState,
  reducers: {
    startActivity: {
      reducer: (s, a: PayloadAction<PulseActivity>) => {
        s.items.push(a.payload);
      },
      prepare: (kind: PulseActivityKind, app: string) => {
        nextId += 1;
        return { payload: { id: nextId, kind, status: "active" as const, progress: null, app } };
      },
    },
    setActivityProgress: (s, a: PayloadAction<{ id: number; progress: number | null }>) => {
      const item = s.items.find((x) => x.id === a.payload.id);
      if (item) item.progress = a.payload.progress;
    },
    finishActivity: (s, a: PayloadAction<{ id: number; status: "done" | "failed" }>) => {
      const item = s.items.find((x) => x.id === a.payload.id);
      if (!item) return;
      item.status = a.payload.status;
      item.progress = a.payload.status === "done" ? 1 : item.progress;
    },
    removeActivity: (s, a: PayloadAction<number>) => {
      s.items = s.items.filter((x) => x.id !== a.payload);
    },
  },
});

export const { startActivity, setActivityProgress, finishActivity, removeActivity } = slice.actions;
export default slice.reducer;
