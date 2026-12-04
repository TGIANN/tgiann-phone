import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export interface TDropTarget {
  src: number;
  name: string;
  /** Their shared photo (or the custom one saved on my contact). */
  avatarUrl?: string;
}

/** Server outcomes of a request, fed by the tdropResult NUI event. */
export type TDropResultStatus = "accepted" | "declined" | "timeout" | "cancelled" | "failed";

/** "sending" = send call in flight, "waiting" = the receiver has the banner. */
export type TDropStatus = "sending" | "waiting" | TDropResultStatus;

/** What the share sheet is sharing: a phone number, a note or a map point. */
export type TDropPayload =
  | {
      kind: "number";
      /** Display name attached to the shared number. */
      name: string;
      /** Raw digits. */
      number: string;
    }
  | {
      kind: "note";
      noteId: number;
      /** Note title shown in the sheet's sharing card. */
      title: string;
    }
  | {
      kind: "location";
      x: number;
      y: number;
      /** Place name / street shown in the sheet and on the receiver's banner. */
      label?: string;
    }
  | {
      kind: "media";
      url: string;
      mediaType: "image" | "video";
      orientation: "portrait" | "landscape" | "square";
    }
  | {
      /** Content of a custom app: accepting opens that app on the receiver's phone with `message`. */
      kind: "app";
      app: string;
      appName: string;
      title: string;
      image?: string;
      message?: unknown;
    };

/** One recipient of the open share sheet. */
export interface TDropSend {
  src: number;
  name: string;
  /** Unique per attempt, so a late send answer never lands on a newer attempt. */
  token: number;
  requestId: number | null;
  status: TDropStatus;
  /** Epoch ms after which a still open request is closed locally (backup for a lost server answer). */
  expiresAt: number;
}

export interface TDropState {
  /** What the open share sheet is sharing; null = sheet closed. */
  share: TDropPayload | null;
  /** Per-recipient state of the open sheet, one entry per player. */
  sends: TDropSend[];
  /** Share attempted while TDrop is off: the "turn it on?" dialog holds the payload. */
  enablePrompt: TDropPayload | null;
}

export const isTDropOpen = (status: TDropStatus) => status === "sending" || status === "waiting";

const initialState: TDropState = {
  share: null,
  sends: [],
  enablePrompt: null,
};

const slice = createSlice({
  name: "tdrop",
  initialState,
  reducers: {
    openTDrop: (s, a: PayloadAction<TDropPayload>) => {
      s.share = a.payload;
      s.sends = [];
      s.enablePrompt = null;
    },
    closeTDrop: (s) => {
      s.share = null;
      s.sends = [];
    },
    tDropSendStarted: (s, a: PayloadAction<{ src: number; name: string; token: number; expiresAt: number }>) => {
      const next: TDropSend = { ...a.payload, requestId: null, status: "sending" };
      const index = s.sends.findIndex((send) => send.src === a.payload.src);
      if (index === -1) s.sends.push(next);
      else s.sends[index] = next;
    },
    tDropSendAcked: (s, a: PayloadAction<{ token: number; requestId: number; expiresAt: number }>) => {
      const send = s.sends.find((x) => x.token === a.payload.token);
      if (!send || send.status !== "sending") return;
      send.requestId = a.payload.requestId;
      send.expiresAt = a.payload.expiresAt;
      send.status = "waiting";
    },
    tDropSendFailed: (s, a: PayloadAction<number>) => {
      const send = s.sends.find((x) => x.token === a.payload);
      if (send && isTDropOpen(send.status)) send.status = "failed";
    },
    setTDropResult: (s, a: PayloadAction<{ requestId: number; status: TDropResultStatus }>) => {
      const send = s.sends.find((x) => x.requestId === a.payload.requestId);
      if (send && isTDropOpen(send.status)) send.status = a.payload.status;
    },
    tDropSendsCancelled: (s, a: PayloadAction<number[]>) => {
      for (const send of s.sends) {
        if (a.payload.includes(send.token) && isTDropOpen(send.status)) send.status = "cancelled";
      }
    },
    tDropSendsExpired: (s, a: PayloadAction<number>) => {
      for (const send of s.sends) {
        if (isTDropOpen(send.status) && send.expiresAt <= a.payload) send.status = send.status === "waiting" ? "timeout" : "failed";
      }
    },
    setTDropPrompt: (s, a: PayloadAction<TDropPayload | null>) => {
      s.enablePrompt = a.payload;
    },
  },
});

export const {
  openTDrop,
  closeTDrop,
  tDropSendStarted,
  tDropSendAcked,
  tDropSendFailed,
  setTDropResult,
  tDropSendsCancelled,
  tDropSendsExpired,
  setTDropPrompt,
} = slice.actions;
export default slice.reducer;
