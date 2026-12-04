// tgiann-voice-lib capture files (BCV2): a segment table of timestamped,
// self-contained Ogg Opus clips. Shared by the camera merge, call recordings
// and the Voice Recorder app.

import { fetchServerVoice, isServerVoiceUrl } from "@/lib/voiceTransfer";

export interface VoiceSegment {
  /** Offset from the start of the capture. */
  tMs: number;
  ogg: ArrayBuffer;
}

const MAGIC = "BCV2";
const SEGMENT_TABLE_ENTRY = 10;
const RENDER_SAMPLE_RATE = 48000;
/** Decoded buffers kept around for replays (chat cards, list rows). */
const CACHE_LIMIT = 8;
/** A host that never answers must not leave the play button spinning forever. */
const FETCH_TIMEOUT_MS = 20_000;

export function parseVoiceFile(bytes: Uint8Array): VoiceSegment[] {
  if (bytes.length < 8) return [];
  const magic = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
  if (magic !== MAGIC) return [];

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const segCount = view.getUint32(4, true);
  const segments: VoiceSegment[] = [];
  let tableOffset = 8;
  let dataOffset = 8 + segCount * SEGMENT_TABLE_ENTRY;
  for (let i = 0; i < segCount; i++) {
    const tMs = view.getUint32(tableOffset, true);
    const byteLen = view.getUint32(tableOffset + 6, true);
    tableOffset += SEGMENT_TABLE_ENTRY;
    if (dataOffset + byteLen > bytes.byteLength) break;
    segments.push({ tMs, ogg: bytes.slice(dataOffset, dataOffset + byteLen).buffer as ArrayBuffer });
    dataOffset += byteLen;
  }
  return segments;
}

/** Renders the timestamped clips onto one continuous mono buffer (silence in
 *  between), so playback can seek like a normal track. Empty captures become
 *  silence of the recorded length. */
export async function decodeVoiceFile(bytes: Uint8Array, minDurationMs: number): Promise<AudioBuffer> {
  const segments = parseVoiceFile(bytes);
  const probe = new AudioContext();
  const clips = await Promise.all(segments.map((s) => probe.decodeAudioData(s.ogg).catch(() => null)));
  void probe.close();

  let durationSec = Math.max(0.1, minDurationMs / 1000);
  segments.forEach((seg, i) => {
    const clip = clips[i];
    if (clip) durationSec = Math.max(durationSec, seg.tMs / 1000 + clip.duration);
  });

  const offline = new OfflineAudioContext(1, Math.ceil(durationSec * RENDER_SAMPLE_RATE), RENDER_SAMPLE_RATE);
  segments.forEach((seg, i) => {
    const clip = clips[i];
    if (!clip) return;
    const source = offline.createBufferSource();
    source.buffer = clip;
    source.connect(offline.destination);
    source.start(seg.tMs / 1000);
  });
  return offline.startRendering();
}

const cache = new Map<string, Promise<AudioBuffer>>();

/** Hosted files (webhook / fivemanage) come over https; server-kept ones over the game connection. */
function fetchVoiceBytes(url: string): Promise<Uint8Array> {
  if (isServerVoiceUrl(url)) return fetchServerVoice(url);
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  return fetch(url, { signal: controller.signal })
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.arrayBuffer();
    })
    .then((buf) => new Uint8Array(buf))
    .finally(() => window.clearTimeout(timeout));
}

/** Fetches and decodes a voice file, once per url. */
export function loadVoiceFile(url: string, durationMs: number): Promise<AudioBuffer> {
  const cached = cache.get(url);
  if (cached) return cached;
  const promise = fetchVoiceBytes(url).then((bytes) => decodeVoiceFile(bytes, durationMs));
  promise.catch(() => cache.delete(url));
  cache.set(url, promise);
  if (cache.size > CACHE_LIMIT) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  return promise;
}
