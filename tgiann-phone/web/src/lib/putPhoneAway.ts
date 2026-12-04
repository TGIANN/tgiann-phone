import store from "@/app/store";
import type { RootState } from "@/app/store";
import { closePhone } from "@/store/phoneSlice";
import { closeEmojiPicker } from "@/lib/emojiPicker";
import { fetchNui } from "@/lib/nui";

/** A call this phone should keep in view while it is put away. */
export const callOngoing = (s: RootState) =>
  s.activeCall.call?.status === "ringing" ||
  s.activeCall.call?.status === "active" ||
  s.activeCall.call?.status === "voicemail" ||
  s.appCall.call !== null;

/** ESC (or the side button on the lock screen): the phone goes back in the pocket; with a call going on Lua answers
 *  with "peek" and the phone drops to the pulse strip. */
export function putPhoneAway() {
  closeEmojiPicker();
  if (!callOngoing(store.getState())) store.dispatch(closePhone());
  fetchNui("uiClosed").catch(() => {});
}
