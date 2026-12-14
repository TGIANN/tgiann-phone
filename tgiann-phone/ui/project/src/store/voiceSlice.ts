import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export interface VoiceMemo {
  id: number;
  name: string;
  /** Hosted voice file (BCV2). */
  url: string;
  /** Length in ms. */
  duration: number;
  folderId?: number | null;
  /** Epoch ms. */
  createdAt: number;
}

export interface VoiceFolder {
  id: number;
  name: string;
  createdAt: number;
}

export interface VoicePayload {
  memos: VoiceMemo[];
  /** Only present on the first page. */
  folders?: VoiceFolder[];
  hasMore?: boolean;
}

interface VoiceState {
  memos: VoiceMemo[];
  folders: VoiceFolder[];
  loaded: boolean;
  hasMore: boolean;
  /** Recording screen is up; the app reopens on it while a capture runs. */
  recorderOpen: boolean;
  /** Epoch ms the server-side capture started, null while idle. Survives leaving the app. */
  recordingSince: number | null;
  /** The finished file is on its way to storage. */
  saving: boolean;
}

const initialState: VoiceState = {
  memos: [],
  folders: [],
  loaded: false,
  hasMore: false,
  recorderOpen: false,
  recordingSince: null,
  saving: false,
};

const slice = createSlice({
  name: "voice",
  initialState,
  reducers: {
    setVoiceData: (s, a: PayloadAction<VoicePayload | null | undefined>) => {
      s.memos = Array.isArray(a.payload?.memos) ? a.payload.memos : [];
      s.folders = Array.isArray(a.payload?.folders) ? a.payload.folders : [];
      s.hasMore = a.payload?.hasMore === true;
      s.loaded = true;
    },
    appendVoice: (s, a: PayloadAction<VoicePayload | null | undefined>) => {
      const incoming = Array.isArray(a.payload?.memos) ? a.payload.memos : [];
      const known = new Set(s.memos.map((m) => m.id));
      for (const memo of incoming) {
        if (!known.has(memo.id)) s.memos.push(memo);
      }
      s.hasMore = a.payload?.hasMore === true;
    },
    upsertMemo: (s, a: PayloadAction<VoiceMemo>) => {
      const i = s.memos.findIndex((m) => m.id === a.payload.id);
      if (i === -1) s.memos.unshift(a.payload);
      else s.memos[i] = a.payload;
    },
    patchMemo: (s, a: PayloadAction<{ id: number; changes: Partial<VoiceMemo> }>) => {
      const memo = s.memos.find((m) => m.id === a.payload.id);
      if (memo) Object.assign(memo, a.payload.changes);
    },
    removeMemos: (s, a: PayloadAction<number[]>) => {
      s.memos = s.memos.filter((m) => !a.payload.includes(m.id));
    },
    assignMemosToFolder: (s, a: PayloadAction<{ ids: number[]; folderId: number | null }>) => {
      for (const memo of s.memos) {
        if (a.payload.ids.includes(memo.id)) memo.folderId = a.payload.folderId;
      }
    },
    addVoiceFolder: (s, a: PayloadAction<VoiceFolder>) => {
      s.folders.unshift(a.payload);
    },
    removeVoiceFolder: (s, a: PayloadAction<number>) => {
      s.folders = s.folders.filter((f) => f.id !== a.payload);
      for (const memo of s.memos) {
        if (memo.folderId === a.payload) memo.folderId = null;
      }
    },
    setRecorderOpen: (s, a: PayloadAction<boolean>) => {
      s.recorderOpen = a.payload;
    },
    setRecordingSince: (s, a: PayloadAction<number | null>) => {
      s.recordingSince = a.payload;
    },
    setVoiceSaving: (s, a: PayloadAction<boolean>) => {
      s.saving = a.payload;
    },
  },
});

export const {
  setVoiceData,
  appendVoice,
  upsertMemo,
  patchMemo,
  removeMemos,
  assignMemosToFolder,
  addVoiceFolder,
  removeVoiceFolder,
  setRecorderOpen,
  setRecordingSince,
  setVoiceSaving,
} = slice.actions;
export default slice.reducer;
