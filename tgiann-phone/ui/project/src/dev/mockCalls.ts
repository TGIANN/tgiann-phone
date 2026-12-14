import store from "@/app/store";
import { setCallState } from "@/store/activeCallSlice";
import type { PhoneCallParticipantView, PhoneCallView } from "@/types/phone";

/* Browser call server (vite dev, website demo): the call buttons answer with the next call state, the way
   server/calls.lua pushes "callState" after each action. */

const PUSH_MS = 120;
const ANSWER_MS = 2500;

type CallAction = "start" | "accept" | "decline" | "hangup" | "hold" | "mute" | "speaker";

const current = () => store.getState().activeCall.call;
const me = () => store.getState().phone.phoneNumber ?? "5551230142";

function push(view: PhoneCallView | null, delay = PUSH_MS) {
  window.setTimeout(() => store.dispatch(setCallState(view)), delay);
}

function seat(number: string, state: PhoneCallParticipantView["state"], video = false): PhoneCallParticipantView {
  return { number, state, muted: false, hold: false, speaker: false, video };
}

function withSeats(call: PhoneCallView, fn: (p: PhoneCallParticipantView) => PhoneCallParticipantView): PhoneCallView {
  return { ...call, participants: (call.participants ?? []).map(fn) };
}

function end(call: PhoneCallView, reason: PhoneCallView["endReason"]) {
  push({ ...withSeats(call, (p) => ({ ...p, state: p.state === "joined" ? "left" : p.state })), status: "ended", endReason: reason, endedAt: Date.now() });
}

/** Answer of one call action; `data` is what the page sent. */
export function mockCall(action: CallAction, data: Record<string, unknown> = {}): { ok: boolean } {
  const call = current();
  const mine = me();
  if (action === "start") {
    const number = String(data.number ?? "");
    const video = data.video === true;
    const id = Date.now();
    const ringing: PhoneCallView = {
      id,
      status: "ringing",
      owner: mine,
      me: mine,
      direction: "outgoing",
      startedAt: Date.now(),
      video,
      participants: [seat(mine, "joined", video), seat(number, "ringing")],
    };
    push(ringing);
    // The other side picks up after a few rings
    window.setTimeout(() => {
      const now = current();
      if (now?.id !== id || now.status !== "ringing") return;
      store.dispatch(setCallState({ ...withSeats(now, (p) => ({ ...p, state: "joined", video: p.video || video })), status: "active", answeredAt: Date.now() }));
    }, ANSWER_MS);
    return { ok: true };
  }
  if (!call) return { ok: false };
  switch (action) {
    case "accept":
      push({ ...withSeats(call, (p) => ({ ...p, state: p.state === "ringing" ? "joined" : p.state })), status: "active", answeredAt: Date.now() });
      break;
    case "decline":
      end(call, "declined");
      break;
    case "hangup":
      end(call, call.status === "ringing" ? "cancelled" : "ended");
      break;
    case "hold":
    case "mute":
    case "speaker": {
      const key = action === "mute" ? "muted" : action;
      push(withSeats(call, (p) => (p.number === (call.me ?? mine) ? { ...p, [key]: data.on === true } : p)), 0);
      break;
    }
  }
  return { ok: true };
}
