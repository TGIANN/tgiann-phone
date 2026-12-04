import { useEffect, useRef, useState } from "react";
import { useNuiEvent } from "fivem-nui-react";
import { fetchNui } from "@/lib/nui";
import { base64ToBytes, mergeVoiceIntoVideo } from "@/lib/videoMerge";
import { uploadVideo } from "@/lib/photoUpload";
import {
  beginCaptureUpload,
  cancelCapture,
  finishCapture,
} from "@/lib/cameraCapture";
import { MOCK_VIDEO_START } from "@/dev/mockNui";
import type { GameView } from "@lib-shared/video/gameView";

const FPS = 25;
// Discord webhooks cap at 10 MB — 30s * 1.5 Mbit/s + audio stays well under it
const BITRATE = 1_500_000;
const VOICE_WAIT_MS = 8000;

interface VideoStartInfo {
  ok?: boolean;
  maxSeconds?: number;
}

/** Camera video pipeline: canvas capture → voice-lib merge → webhook upload → gallery. */
export function useVideoRecorder(
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  viewRef: React.RefObject<GameView | null>,
) {
  const [recording, setRecording] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [failed, setFailed] = useState(false);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const maxSecondsRef = useRef(30);
  const orientationRef = useRef<"portrait" | "landscape">("portrait");
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const elapsedRef = useRef(0);
  const stopRef = useRef<() => void>(() => {});

  // Captured nearby-voice payload arrives chunked from Lua after videoStop
  const voiceParts = useRef<{
    parts: string[];
    total: number;
    resolve: ((data: string) => void) | null;
  }>({
    parts: [],
    total: 0,
    resolve: null,
  });

  useNuiEvent<{ index: number; total: number; data: string }>(
    "videoVoiceChunk",
    (chunk) => {
      const state = voiceParts.current;
      state.total = chunk.total;
      state.parts[chunk.index - 1] = chunk.data;
      const complete =
        state.parts.filter((p) => p !== undefined).length >= state.total;
      if (complete && state.resolve) {
        state.resolve(state.parts.join(""));
        state.resolve = null;
      }
    },
  );

  const waitForVoice = () =>
    new Promise<string>((resolve) => {
      const state = voiceParts.current;
      state.parts = [];
      state.total = 0;
      state.resolve = resolve;
      setTimeout(() => {
        if (state.resolve) {
          state.resolve(state.parts.join(""));
          state.resolve = null;
        }
      }, VOICE_WAIT_MS);
    });

  const start = async (orientation: "portrait" | "landscape" = "portrait") => {
    const canvas = canvasRef.current;
    if (!canvas || recording || processing) return;
    orientationRef.current = orientation;

    const info = await fetchNui<VideoStartInfo>(
      "videoStart",
      {},
      { mockData: MOCK_VIDEO_START, mockDelay: 100 },
    );
    if (!info?.ok) return;
    maxSecondsRef.current = info.maxSeconds ?? 30;

    viewRef.current?.setRecording(FPS);
    const stream = canvas.captureStream(FPS);
    const recorder = new MediaRecorder(stream, {
      mimeType: "video/webm; codecs=vp8",
      videoBitsPerSecond: BITRATE,
    });
    chunksRef.current = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size) chunksRef.current.push(e.data);
    };
    recorder.start(1000);
    recorderRef.current = recorder;

    setFailed(false);
    setElapsed(0);
    elapsedRef.current = 0;
    setRecording(true);
    timerRef.current = setInterval(() => {
      setElapsed((prev) => {
        elapsedRef.current = prev + 1;
        if (prev + 1 >= maxSecondsRef.current) stopRef.current();
        return prev + 1;
      });
    }, 1000);
  };

  const stop = async () => {
    const recorder = recorderRef.current;
    if (!recorder || processing) return;
    recorderRef.current = null;
    if (timerRef.current) clearInterval(timerRef.current);
    setRecording(false);
    setProcessing(true);
    beginCaptureUpload();

    const voicePromise = waitForVoice();
    const stopped = new Promise<void>((resolve) => {
      recorder.onstop = () => resolve();
    });
    recorder.stop();
    const voiceIncoming = await fetchNui<boolean>(
      "videoStop",
      { discard: false },
      { mockData: false, mockDelay: 100 },
    );
    await stopped;
    recorder.stream.getTracks().forEach((t) => t.stop());
    viewRef.current?.setRecording(null);

    const videoBlob = new Blob(chunksRef.current, { type: "video/webm" });
    chunksRef.current = [];

    const voiceBase64 = voiceIncoming === true ? await voicePromise : "";
    const finalBlob = await mergeVoiceIntoVideo(
      videoBlob,
      base64ToBytes(voiceBase64),
      BITRATE,
      elapsedRef.current * 1000,
    );

    // From here the pulse tracks it (photo/video share the upload activity)
    setProcessing(false);
    const item = await uploadVideo(finalBlob, orientationRef.current);
    if (!item?.id) setFailed(true);
    // An app asked for a video: hand the url over and go back there
    if (item?.url) finishCapture(item.url);
    else cancelCapture(true);
  };
  useEffect(() => {
    stopRef.current = stop;
  });

  // Unmount mid-recording: kill the recorder and discard the server-side voice capture
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      const recorder = recorderRef.current;
      if (recorder) {
        recorder.stop();
        recorder.stream.getTracks().forEach((t) => t.stop());
        recorderRef.current = null;
        fetchNui("videoStop", { discard: true }).catch(() => {});
      }
    };
  }, []);

  return { recording, processing, elapsed, failed, start, stop };
}
