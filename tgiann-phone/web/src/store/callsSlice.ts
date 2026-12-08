import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { PhoneCallLog, PhoneVoicemail } from "@/types/phone";
import { numberRenamed } from "@/store/numberRenamed";

export type CallDirection = PhoneCallLog["direction"];
export type CallsFilter = "all" | "missed" | "voicemail";
export type PhoneAppTab = "calls" | "contacts";

/** One recents row; the name is resolved from contacts at render time. */
export type CallEntry = PhoneCallLog;

export interface CallsState {
  /** Bottom bar tab of the phone app. */
  tab: PhoneAppTab;
  filter: CallsFilter;
  recents: CallEntry[];
  /** Fetched this session (paged; a finished call invalidates). */
  recentsLoaded: boolean;
  hasMoreRecents: boolean;
  /** Numbers this phone blocked (they never ring). */
  blocked: string[];
  voicemails: PhoneVoicemail[];
  voicemailsLoaded: boolean;
  hasMoreVoicemails: boolean;
  /** Number whose full call history is open on top of the app. */
  detailNumber: string | null;
  keypadOpen: boolean;
  keypadValue: string;
}

const MAX_DIAL_LENGTH = 15;

const initialState: CallsState = {
  tab: "calls",
  filter: "all",
  recents: [],
  recentsLoaded: false,
  hasMoreRecents: false,
  blocked: [],
  voicemails: [],
  voicemailsLoaded: false,
  hasMoreVoicemails: false,
  detailNumber: null,
  keypadOpen: false,
  keypadValue: "",
};

const slice = createSlice({
  name: "calls",
  initialState,
  reducers: {
    setPhoneTab: (s, a: PayloadAction<PhoneAppTab>) => {
      s.tab = a.payload;
      if (a.payload !== "calls") {
        s.keypadOpen = false;
        s.keypadValue = "";
      }
    },
    setCallsFilter: (s, a: PayloadAction<CallsFilter>) => {
      s.filter = a.payload;
    },
    setRecents: (s, a: PayloadAction<{ calls: CallEntry[]; hasMore: boolean; blocked?: string[] }>) => {
      s.recents = a.payload.calls;
      s.hasMoreRecents = a.payload.hasMore;
      s.recentsLoaded = true;
      if (a.payload.blocked) s.blocked = a.payload.blocked;
    },
    appendRecents: (s, a: PayloadAction<{ calls: CallEntry[]; hasMore: boolean }>) => {
      const known = new Set(s.recents.map((c) => c.id));
      s.recents.push(...a.payload.calls.filter((c) => !known.has(c.id)));
      s.hasMoreRecents = a.payload.hasMore;
    },
    /** A call just ended: the next open refetches the first page. */
    invalidateRecents: (s) => {
      s.recentsLoaded = false;
    },
    setVoicemails: (s, a: PayloadAction<{ voicemails: PhoneVoicemail[]; hasMore: boolean }>) => {
      s.voicemails = a.payload.voicemails;
      s.hasMoreVoicemails = a.payload.hasMore;
      s.voicemailsLoaded = true;
    },
    appendVoicemails: (s, a: PayloadAction<{ voicemails: PhoneVoicemail[]; hasMore: boolean }>) => {
      const known = new Set(s.voicemails.map((v) => v.id));
      s.voicemails.push(...a.payload.voicemails.filter((v) => !known.has(v.id)));
      s.hasMoreVoicemails = a.payload.hasMore;
    },
    /** A new message arrived: the next look refetches the first page. */
    invalidateVoicemails: (s) => {
      s.voicemailsLoaded = false;
    },
    markVoicemailListened: (s, a: PayloadAction<number>) => {
      const vm = s.voicemails.find((v) => v.id === a.payload);
      if (vm) vm.listened = true;
    },
    removeVoicemail: (s, a: PayloadAction<number>) => {
      s.voicemails = s.voicemails.filter((v) => v.id !== a.payload);
    },
    setCallDetailNumber: (s, a: PayloadAction<string | null>) => {
      s.detailNumber = a.payload;
    },
    setNumberBlocked: (s, a: PayloadAction<{ number: string; blocked: boolean }>) => {
      s.blocked = s.blocked.filter((n) => n !== a.payload.number);
      if (a.payload.blocked) s.blocked.push(a.payload.number);
    },
    setKeypadOpen: (s, a: PayloadAction<boolean>) => {
      s.keypadOpen = a.payload;
      if (!a.payload) s.keypadValue = "";
    },
    keypadPress: (s, a: PayloadAction<string>) => {
      if (s.keypadValue.length >= MAX_DIAL_LENGTH) return;
      s.keypadValue += a.payload;
    },
    /** Prefills the dial sheet (edit number before call). */
    setKeypadValue: (s, a: PayloadAction<string>) => {
      s.keypadValue = a.payload.slice(0, MAX_DIAL_LENGTH);
    },
    keypadBackspace: (s) => {
      s.keypadValue = s.keypadValue.slice(0, -1);
    },
  },
  extraReducers: (b) => {
    b.addCase(numberRenamed, (s, a) => {
      const { old, new: next } = a.payload;
      for (const r of s.recents) if (r.number === old) r.number = next;
      for (const v of s.voicemails) if (v.number === old) v.number = next;
      s.blocked = s.blocked.map((n) => (n === old ? next : n)).filter((n, i, list) => list.indexOf(n) === i);
      if (s.detailNumber === old) s.detailNumber = next;
    });
  },
});

export const {
  setPhoneTab,
  setCallsFilter,
  setRecents,
  appendRecents,
  invalidateRecents,
  setVoicemails,
  appendVoicemails,
  invalidateVoicemails,
  markVoicemailListened,
  removeVoicemail,
  setCallDetailNumber,
  setNumberBlocked,
  setKeypadOpen,
  keypadPress,
  setKeypadValue,
  keypadBackspace,
} = slice.actions;
export default slice.reducer;
