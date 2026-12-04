import { fetchNui } from "@/lib/nui";
import store from "@/app/store";
import { addNotification } from "@/store/notifSlice";
import { setRecordingSince, setVoiceSaving, upsertMemo, type VoiceMemo } from "@/store/voiceSlice";
import { finishActivity, removeActivity, setActivityProgress, startActivity } from "@/store/pulseActivitySlice";
import { setVoiceTalking } from "@/lib/voiceLevel";
import { MOCK_VOICE_RECORD_START, MOCK_VOICE_RECORD_STOP } from "@/dev/mockNui";

/* Voice memo capture, independent of the screen that started it: the player
   can leave the app (the pulse shows the red dot) and the memo still lands
   in the list. The capture and its storage run on the server (tgiann-voice-lib),
   the phone only waits for the saved row. The hard time limit stops it even
   with the phone closed. */

/** How long the finished state stays on the pulse before it collapses. */
const SETTLE_MS = 1800;

interface StartResult {
  ok: boolean;
  error?: string;
  maxSeconds?: number;
}

interface StopResult {
  ok: boolean;
  error?: string;
  /** The stored recording, present when ok. */
  memo?: VoiceMemo;
}

let limitTimer: number | null = null;
let activityId: number | null = null;

function notify(key: string) {
  const dict = store.getState().lang.dict;
  store.dispatch(addNotification({ app: "voice", title: dict.UI_VR_TITLE ?? "Voice Recorder", message: dict[key] ?? key }));
}

export async function startVoiceRecording(): Promise<boolean> {
  if (store.getState().voice.recordingSince !== null) return false;
  const res = await fetchNui<StartResult>("voiceRecordStart", {}, { mockData: MOCK_VOICE_RECORD_START, mockDelay: 150 });
  if (!res?.ok) {
    notify(res?.error ?? "UI_VR_ERR_OFF");
    return false;
  }
  store.dispatch(setRecordingSince(Date.now()));
  activityId = store.dispatch(startActivity("voice", "voice")).payload.id;
  const maxSeconds = res.maxSeconds ?? store.getState().phone.voiceMaxSeconds;
  limitTimer = window.setTimeout(() => void stopVoiceRecording(false), maxSeconds * 1000);
  return true;
}

/** Ends the capture; kept recordings come back as a saved memo row. */
export async function stopVoiceRecording(discard: boolean): Promise<void> {
  if (store.getState().voice.recordingSince === null) return;
  if (limitTimer !== null) window.clearTimeout(limitTimer);
  limitTimer = null;
  store.dispatch(setRecordingSince(null));
  setVoiceTalking(false);
  const id = activityId;
  activityId = null;

  if (discard) {
    await fetchNui("voiceRecordStop", { discard: true }, { mockData: { ok: true }, mockDelay: 50 }).catch(() => {});
    if (id !== null) store.dispatch(removeActivity(id));
    return;
  }

  store.dispatch(setVoiceSaving(true));
  if (id !== null) store.dispatch(setActivityProgress({ id, progress: null }));
  let memo: VoiceMemo | null = null;
  try {
    const res = await fetchNui<StopResult>("voiceRecordStop", { discard: false }, { mockData: MOCK_VOICE_RECORD_STOP, mockDelay: 900 });
    memo = res?.ok && res.memo?.id ? res.memo : null;
  } finally {
    store.dispatch(setVoiceSaving(false));
    if (id !== null) {
      store.dispatch(finishActivity({ id, status: memo ? "done" : "failed" }));
      window.setTimeout(() => store.dispatch(removeActivity(id)), SETTLE_MS);
    }
  }
  if (memo) {
    if (store.getState().voice.loaded) store.dispatch(upsertMemo(memo));
  } else {
    notify("UI_VR_SAVE_FAILED");
  }
}
