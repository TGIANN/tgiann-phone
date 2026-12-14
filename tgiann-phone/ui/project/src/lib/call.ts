import { fetchNui } from "@/lib/nui";
import store from "@/app/store";
import { addNotification } from "@/store/notifSlice";
import { dismissLocalCall, setLocalFailedCall } from "@/store/activeCallSlice";
import { playSound } from "@/lib/sound";
import { resolveCallSound } from "@/lib/callSounds";
import { formatPhoneNumber, isPhoneNumber } from "@/lib/format";
import type { CallActionResult } from "@/types/phone";
import { mockCall } from "@/dev/mockCalls";

/** Failed call action: busy tone + a phone notification on the pulse
 *  (transient, not stored). Title = who was dialed, message = the reason. */
export function showCallError(key: string, number?: string) {
  const s = store.getState();
  const busy = resolveCallSound(s.phone.callSounds, "busy", s.settings.volumes.ringtone);
  if (busy) playSound(busy.file, busy.volume);
  const contact = number ? s.contacts.contacts.find((c) => c.number === number) : undefined;
  const line = number ? s.phone.fixedLines.find((l) => l.number === number) : undefined;
  const title = contact?.name ?? line?.label ?? (number ? formatPhoneNumber(number) : (s.lang.dict.UI_CALL ?? "Call"));
  store.dispatch(addNotification({ app: "phone", title, message: s.lang.dict[key] ?? key }));
}

/** Dials a number from anywhere (keypad, contact card, recents, chat header). */
export async function startCall(number: string, video = false): Promise<boolean> {
  const digits = number.replace(/\D/g, "");
  if (!isPhoneNumber(digits, store.getState().phone.numberMinLength, store.getState().phone.fixedLines)) {
    showCallError("UI_CALL_ERR_INVALID", digits);
    return false;
  }
  if (store.getState().activeCall.call && store.getState().activeCall.call?.status !== "ended") {
    showCallError("UI_CALL_ERR_IN_CALL", digits);
    return false;
  }
  const res = await fetchNui<CallActionResult>("callStart", { number: digits, video }, { mockData: __PHONE_MOCK__ ? mockCall("start", { number: digits, video }) : undefined, mockDelay: 150 });
  if (!res?.ok) {
    const error = res?.error ?? "UI_CALL_ERR_UNAVAILABLE";
    // The network answers on the call screen itself, like a real operator message
    if (error === "UI_CALL_ERR_UNAVAILABLE" || error === "UI_CALL_ERR_BUSY") {
      store.dispatch(setLocalFailedCall({ number: digits, me: store.getState().phone.phoneNumber, reason: error === "UI_CALL_ERR_BUSY" ? "busy" : "unavailable" }));
      return false;
    }
    showCallError(error, digits);
    return false;
  }
  return true;
}

export const acceptCall = () => fetchNui("callAccept", undefined, { mockData: __PHONE_MOCK__ ? mockCall("accept") : undefined }).catch(() => {});
export const declineCall = () => fetchNui("callDecline", undefined, { mockData: __PHONE_MOCK__ ? mockCall("decline") : undefined }).catch(() => {});
export const hangupCall = () => {
  const call = store.getState().activeCall.call;
  if (call && call.id < 0) {
    store.dispatch(dismissLocalCall());
    return Promise.resolve();
  }
  return fetchNui("callHangup", undefined, { mockData: __PHONE_MOCK__ ? mockCall("hangup") : undefined }).catch(() => {});
};
export const setCallHold = (on: boolean) => fetchNui("callHold", { on }, { mockData: __PHONE_MOCK__ ? mockCall("hold", { on }) : undefined }).catch(() => {});
export const setCallMute = (on: boolean) => fetchNui("callMute", { on }, { mockData: __PHONE_MOCK__ ? mockCall("mute", { on }) : undefined }).catch(() => {});
export const setCallSpeaker = (on: boolean) => fetchNui("callSpeaker", { on }, { mockData: __PHONE_MOCK__ ? mockCall("speaker", { on }) : undefined }).catch(() => {});

export async function inviteToCall(number: string) {
  const res = await fetchNui<CallActionResult>("callInvite", { number }, { mockData: { ok: true }, mockDelay: 150 });
  if (!res?.ok) showCallError(res?.error ?? "UI_CALL_ERR_UNAVAILABLE", number);
}

export async function setCallRecording(on: boolean) {
  const res = await fetchNui<CallActionResult>("callRecord", { on }, { mockData: { ok: true }, mockDelay: 150 });
  if (!res?.ok) showCallError(res?.error ?? "UI_CALL_ERR_RECORD_OFF");
}
