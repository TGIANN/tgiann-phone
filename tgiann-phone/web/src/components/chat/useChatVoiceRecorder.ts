import { useCallback, useEffect, useRef, useState } from "react";
import { fetchNui } from "@/lib/nui";
import store from "@/app/store";
import { addNotification } from "@/store/notifSlice";
import { setVoiceTalking } from "@/lib/voiceLevel";
import type { ChatAttachment } from "@/types/phone";
import { MOCK_VOICE_RECORD_START, MOCK_VOICE_RECORD_STOP_FILE } from "@/dev/mockNui";

/* Voice message from the compose bar: the same server-side capture as the
   Voice Recorder app, but the file is only stored (no memo row) and goes out
   as a "voice" attachment. Leaving the chat mid-recording discards it. */

interface StartResult {
  ok: boolean;
  error?: string;
  maxSeconds?: number;
}

interface StopResult {
  ok: boolean;
  url?: string;
  duration?: number;
}

export interface ChatVoiceRecorder {
  /** Epoch ms the capture started, null while idle. */
  since: number | null;
  /** The file is being stored and sent. */
  sending: boolean;
  start: () => void;
  cancel: () => void;
  finish: () => void;
}

function notify(key: string) {
  const dict = store.getState().lang.dict;
  store.dispatch(addNotification({ app: "messages", title: dict.UI_MSG_TITLE ?? "Messages", message: dict[key] ?? key }));
}

export function useChatVoiceRecorder(onRecorded: (attachment: ChatAttachment) => void): ChatVoiceRecorder {
  const [since, setSince] = useState<number | null>(null);
  const [sending, setSending] = useState(false);
  const sinceRef = useRef<number | null>(null);
  const limitTimer = useRef<number | null>(null);
  const onRecordedRef = useRef(onRecorded);
  useEffect(() => {
    onRecordedRef.current = onRecorded;
  }, [onRecorded]);

  const clearLimit = () => {
    if (limitTimer.current !== null) window.clearTimeout(limitTimer.current);
    limitTimer.current = null;
  };

  const stop = useCallback(async (discard: boolean) => {
    if (sinceRef.current === null) return;
    sinceRef.current = null;
    clearLimit();
    setSince(null);
    setVoiceTalking(false);
    if (discard) {
      await fetchNui("voiceRecordStop", { discard: true }, { mockData: { ok: true }, mockDelay: 50 }).catch(() => {});
      return;
    }
    setSending(true);
    try {
      const res = await fetchNui<StopResult>("voiceRecordStop", { discard: false, save: false }, { mockData: MOCK_VOICE_RECORD_STOP_FILE, mockDelay: 600 });
      if (!res?.ok || !res.url) {
        notify("UI_VR_SAVE_FAILED");
        return;
      }
      const name = store.getState().lang.dict.UI_MSG_VOICE_MESSAGE ?? "Voice message";
      onRecordedRef.current({ type: "voice", name, url: res.url, duration: res.duration ?? 0 });
    } finally {
      setSending(false);
    }
  }, []);

  const start = useCallback(async () => {
    if (sinceRef.current !== null || sending) return;
    // memo false: a chat message is never kept as a memo, so a full Voice Recorder does not block it
    const res = await fetchNui<StartResult>("voiceRecordStart", { memo: false }, { mockData: MOCK_VOICE_RECORD_START, mockDelay: 150 });
    if (!res?.ok) {
      notify(res?.error ?? "UI_VR_ERR_OFF");
      return;
    }
    const now = Date.now();
    sinceRef.current = now;
    setSince(now);
    const maxSeconds = res.maxSeconds ?? store.getState().phone.voiceMaxSeconds;
    limitTimer.current = window.setTimeout(() => void stop(false), maxSeconds * 1000);
  }, [sending, stop]);

  // Closing the chat mid-recording drops the capture
  useEffect(
    () => () => {
      if (sinceRef.current !== null) void stop(true);
    },
    [stop]
  );

  return {
    since,
    sending,
    start: () => void start(),
    cancel: () => void stop(true),
    finish: () => void stop(false),
  };
}
