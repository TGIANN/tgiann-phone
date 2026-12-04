import { useSyncExternalStore } from "react";
import { createVideoStreams, type VideoStreamsState } from "@lib-shared/video/streams";

/** Live streams of the phone's video call. */
export const videoStreams = createVideoStreams();

export function useVideoStreams(): VideoStreamsState {
  return useSyncExternalStore(videoStreams.subscribe, videoStreams.get);
}
