import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { ActionGesture } from "@/store/tgiKeyTypes";

export type SettingsPage =
  | "main"
  | "general"
  | "security"
  | "display"
  | "wallpapers"
  | "sounds"
  | "dnd"
  | "notifications"
  | "sim"
  | "apps"
  | "appDetail"
  | "changePin"
  | "pinSettings"
  | "tgiFace"
  | "profile"
  | "language"
  | "contacts"
  | "animations"
  | "glass"
  | "tgiKey"
  | "actionApp"
  | "appNotifs"
  | "tgiAvatar"
  | "streamer"
  | "reset"
  | "frame"
  | "pet";

interface SettingsAppState {
  /** Navigation stack, last entry is the visible page. */
  stack: SettingsPage[];
  /** App the appDetail page shows. */
  selectedAppId: string | null;
  /** Gesture the TGI Key page edits (kept while its app picker is pushed). */
  actionGesture: ActionGesture;
}

const initialState: SettingsAppState = {
  stack: ["main"],
  selectedAppId: null,
  actionGesture: "hold",
};

const slice = createSlice({
  name: "settingsApp",
  initialState,
  reducers: {
    pushSettingsPage: (s, a: PayloadAction<SettingsPage>) => {
      s.stack.push(a.payload);
    },
    popSettingsPage: (s) => {
      if (s.stack.length > 1) s.stack.pop();
    },
    resetSettingsApp: (s) => {
      s.stack = ["main"];
      s.selectedAppId = null;
    },
    setActionGesture: (s, a: PayloadAction<ActionGesture>) => {
      s.actionGesture = a.payload;
    },
    openAppDetail: (s, a: PayloadAction<string>) => {
      s.selectedAppId = a.payload;
      s.stack.push("appDetail");
    },
    openAppNotifs: (s, a: PayloadAction<string>) => {
      s.selectedAppId = a.payload;
      s.stack.push("appNotifs");
    },
  },
});

export const { pushSettingsPage, popSettingsPage, resetSettingsApp, openAppDetail, openAppNotifs, setActionGesture } = slice.actions;
export default slice.reducer;
