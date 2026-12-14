import { useSyncExternalStore } from "react";
import { getVoicePlayerState, subscribeVoicePlayer, type VoicePlayerState } from "@/lib/voicePlayer";

const IDLE: VoicePlayerState = { key: null, status: "idle", positionMs: 0, durationMs: 0 };

/** Player state for one clip: idle unless the shared player holds this key. */
export function useVoicePlayer(key: string): VoicePlayerState {
  const state = useSyncExternalStore(subscribeVoicePlayer, getVoicePlayerState);
  return state.key === key ? state : IDLE;
}
