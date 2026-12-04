import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { PhoneCallView } from "@/types/phone";

export interface ActiveCallState {
  /** Live call as the server sees it for this phone; null = no call. */
  call: PhoneCallView | null;
  /** Local clock when the call went active (timer base, server clocks differ). */
  activeSince: number | null;
  /** Call screen tucked away (home indicator / other app); the pulse pill brings it back. */
  minimized: boolean;
  keypadOpen: boolean;
  addOpen: boolean;
  /** Number of the participant who started recording (notice banner). */
  recordingNotice: string | null;
  /** Ended call kept on screen for the goodbye beat. */
  endedAt: number | null;
  /** This phone streams its camera (lib/videoCall.ts owns the streams). */
  videoOn: boolean;
  /** Who is speaking right now (server relays voice activity), by number. */
  talking: Record<string, boolean>;
  /** Someone left, or an invite was declined or rang out (short banner on the call screen). */
  inviteNotice: CallInviteNotice | null;
  /** Camera turned itself on after joining a video call (short "Your camera is on" notice), local time. */
  cameraNotice: number | null;
}

export interface CallInviteNotice {
  number: string;
  reason: "declined" | "missed" | "left";
  at: number;
}

/** Another seat that left, or rang in the previous view and no longer does without joining. */
function inviteOutcome(prev: PhoneCallView | null, view: PhoneCallView): CallInviteNotice | null {
  if (!prev || prev.id !== view.id || view.status !== "active") return null;
  for (const p of view.participants ?? []) {
    if (p.number === view.me) continue;
    const before = prev.participants?.find((q) => q.number === p.number)?.state;
    if (before === "joined" && p.state === "left") return { number: p.number, reason: "left", at: Date.now() };
    if (before === "ringing" && (p.state === "declined" || p.state === "missed")) return { number: p.number, reason: p.state, at: Date.now() };
  }
  return null;
}

const initialState: ActiveCallState = {
  call: null,
  activeSince: null,
  minimized: false,
  keypadOpen: false,
  addOpen: false,
  recordingNotice: null,
  endedAt: null,
  videoOn: false,
  talking: {},
  inviteNotice: null,
  cameraNotice: null,
};

const slice = createSlice({
  name: "activeCall",
  initialState,
  reducers: {
    setCallState: (s, a: PayloadAction<PhoneCallView | null>) => {
      const view = a.payload;
      if (!view) {
        s.call = null;
        s.activeSince = null;
        s.minimized = false;
        s.keypadOpen = false;
        s.addOpen = false;
        s.endedAt = null;
        s.videoOn = false;
        s.cameraNotice = null;
        return;
      }
      const fresh = !s.call || s.call.id !== view.id;
      // A late "ended" of an earlier call must not replace the call ringing or running now (it silenced the ringtone)
      if (fresh && s.call && view.status === "ended" && (s.call.status === "ringing" || s.call.status === "active")) return;
      if (fresh) {
        s.minimized = false;
        s.keypadOpen = false;
        s.addOpen = false;
        s.activeSince = null;
        s.endedAt = null;
        s.recordingNotice = null;
        s.videoOn = false;
        s.talking = {};
        s.inviteNotice = null;
        s.cameraNotice = null;
      }
      const outcome = inviteOutcome(s.call, view);
      if (outcome) s.inviteNotice = outcome;
      const timing = view.status === "active" || (view.status === "voicemail" && view.voicemail?.recording === true);
      if (timing && s.activeSince === null) s.activeSince = Date.now();
      if (view.status === "ended") {
        s.endedAt = Date.now();
        s.keypadOpen = false;
        s.addOpen = false;
        s.minimized = false;
        s.videoOn = false;
        s.cameraNotice = null;
      }
      s.call = view;
    },
    /** The network refused the call: a local "call" that only plays the operator message. */
    setLocalFailedCall: (s, a: PayloadAction<{ number: string; me: string | null; reason: "unavailable" | "busy" }>) => {
      s.call = {
        id: -Date.now(),
        status: "failed",
        owner: a.payload.me ?? undefined,
        me: a.payload.me ?? undefined,
        direction: "outgoing",
        participants: [{ number: a.payload.number, state: "missed", muted: false, hold: false, speaker: false, video: false }],
        startedAt: Date.now(),
        failReason: a.payload.reason,
      };
      s.activeSince = null;
      s.minimized = false;
      s.keypadOpen = false;
      s.addOpen = false;
      s.endedAt = null;
      s.recordingNotice = null;
    },
    /** Operator message over (or hung up on it). */
    dismissLocalCall: (s) => {
      if (s.call && s.call.id < 0) {
        s.call = null;
        s.activeSince = null;
        s.endedAt = null;
      }
    },
    /** Goodbye beat over — the screen goes away. */
    clearEndedCall: (s) => {
      if (s.call?.status === "ended") {
        s.call = null;
        s.activeSince = null;
        s.endedAt = null;
        s.recordingNotice = null;
      }
    },
    setCallMinimized: (s, a: PayloadAction<boolean>) => {
      s.minimized = a.payload;
      if (a.payload) {
        s.keypadOpen = false;
        s.addOpen = false;
      }
    },
    setCallKeypad: (s, a: PayloadAction<boolean>) => {
      s.keypadOpen = a.payload;
    },
    setCallAddOpen: (s, a: PayloadAction<boolean>) => {
      s.addOpen = a.payload;
    },
    setRecordingNotice: (s, a: PayloadAction<string | null>) => {
      s.recordingNotice = a.payload;
    },
    setVideoOn: (s, a: PayloadAction<boolean>) => {
      s.videoOn = a.payload;
      if (!a.payload) s.cameraNotice = null;
    },
    showCameraNotice: (s, a: PayloadAction<number>) => {
      if (s.videoOn) s.cameraNotice = a.payload;
    },
    clearCameraNotice: (s, a: PayloadAction<number>) => {
      if (s.cameraNotice === a.payload) s.cameraNotice = null;
    },
    clearInviteNotice: (s, a: PayloadAction<number>) => {
      if (s.inviteNotice?.at === a.payload) s.inviteNotice = null;
    },
    setTalking: (s, a: PayloadAction<{ number: string; talking: boolean }>) => {
      if (a.payload.talking) s.talking[a.payload.number] = true;
      else delete s.talking[a.payload.number];
    },
  },
});

export const { setCallState, setLocalFailedCall, dismissLocalCall, clearEndedCall, setCallMinimized, setCallKeypad, setCallAddOpen, setRecordingNotice, setVideoOn, setTalking, clearInviteNotice, showCameraNotice, clearCameraNotice } = slice.actions;
export default slice.reducer;
