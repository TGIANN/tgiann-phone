import store from "@/app/store";
import { fetchNui } from "@/lib/nui";
import { addNotification } from "@/store/notifSlice";
import { loadVoiceFile } from "@/lib/voiceFile";

/* One voice player for the whole phone (recorder list, chat cards): starting a
   clip stops whatever else was playing. State goes out through a tiny store so
   only the components showing that clip re-render. */

export type VoicePlayerStatus = "idle" | "loading" | "playing" | "paused" | "error";

export interface VoicePlayerState {
  /** Owner of the loaded clip ("memo:12", "msg:55"), null while idle. */
  key: string | null;
  status: VoicePlayerStatus;
  positionMs: number;
  durationMs: number;
}

const TICK_MS = 100;

let state: VoicePlayerState = { key: null, status: "idle", positionMs: 0, durationMs: 0 };
const listeners = new Set<() => void>();

let ctx: AudioContext | null = null;
let gain: GainNode | null = null;
let source: AudioBufferSourceNode | null = null;
let buffer: AudioBuffer | null = null;
let offsetSec = 0;
let startedAt = 0;
let ticker: number | null = null;
/** Bumped on every play/stop so a slow decode can't resurrect an abandoned clip. */
let loadToken = 0;

function emit(next: Partial<VoicePlayerState>) {
  state = { ...state, ...next };
  listeners.forEach((fn) => fn());
}

export function subscribeVoicePlayer(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function getVoicePlayerState() {
  return state;
}

function context() {
  if (!ctx) {
    ctx = new AudioContext();
    gain = ctx.createGain();
    gain.connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function stopTicker() {
  if (ticker !== null) window.clearInterval(ticker);
  ticker = null;
}

function killSource() {
  if (!source) return;
  source.onended = null;
  try {
    source.stop();
  } catch {
    /* already stopped */
  }
  source.disconnect();
  source = null;
}

function currentPositionMs() {
  if (!ctx || state.status !== "playing") return state.positionMs;
  return Math.min(state.durationMs, (offsetSec + (ctx.currentTime - startedAt)) * 1000);
}

function startSource(fromSec: number) {
  if (!buffer) return;
  const c = context();
  killSource();
  if (gain) gain.gain.value = store.getState().settings.volumes.media;
  source = c.createBufferSource();
  source.buffer = buffer;
  source.connect(gain ?? c.destination);
  offsetSec = Math.max(0, Math.min(buffer.duration, fromSec));
  startedAt = c.currentTime;
  source.onended = () => {
    // Natural end: rewind, keep the clip loaded so a tap replays it
    source = null;
    stopTicker();
    emit({ status: "paused", positionMs: 0 });
  };
  source.start(0, offsetSec);
  stopTicker();
  ticker = window.setInterval(() => emit({ positionMs: currentPositionMs() }), TICK_MS);
  emit({ status: "playing", positionMs: offsetSec * 1000 });
}

/** Loads (once) and plays a clip; tapping the playing clip pauses it, tapping a paused one resumes. */
export async function toggleVoice(key: string, url: string, durationMs: number) {
  if (state.key === key) {
    if (state.status === "playing") {
      pauseVoice();
      return;
    }
    if (state.status === "paused") {
      startSource(state.positionMs / 1000);
      return;
    }
    if (state.status === "loading") return;
  }
  stopVoice();
  const token = ++loadToken;
  emit({ key, status: "loading", positionMs: 0, durationMs });
  try {
    const decoded = await loadVoiceFile(url, durationMs);
    if (token !== loadToken) return;
    buffer = decoded;
    emit({ durationMs: Math.round(decoded.duration * 1000) });
    startSource(0);
  } catch (err) {
    if (token !== loadToken) return;
    const reason = err instanceof Error ? err.message : String(err);
    fetchNui("camLog", { msg: `voice playback failed (${url}): ${reason}` }).catch(() => {});
    const dict = store.getState().lang.dict;
    store.dispatch(addNotification({ app: "voice", title: dict.UI_VR_TITLE ?? "Voice Recorder", message: dict.UI_VR_LOAD_FAILED ?? "The recording could not be played" }));
    emit({ key: null, status: "idle", positionMs: 0, durationMs: 0 });
  }
}

export function pauseVoice() {
  if (state.status !== "playing") return;
  const positionMs = currentPositionMs();
  killSource();
  stopTicker();
  emit({ status: "paused", positionMs });
}

export function seekVoice(ms: number) {
  if (!buffer || state.key === null) return;
  const clamped = Math.max(0, Math.min(state.durationMs, ms));
  if (state.status === "playing") startSource(clamped / 1000);
  else emit({ status: "paused", positionMs: clamped });
}

export function stopVoice() {
  loadToken += 1;
  killSource();
  stopTicker();
  buffer = null;
  emit({ key: null, status: "idle", positionMs: 0, durationMs: 0 });
}
