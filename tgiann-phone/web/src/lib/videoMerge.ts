// Merges the voice-lib capture (BCV2 file: timestamped self-contained Ogg Opus
// segments) into a recorded webm by replaying the video with the segments
// scheduled on its timeline and re-recording the combined stream.

import { parseVoiceFile } from "@/lib/voiceFile";


export function base64ToBytes(base64: string): Uint8Array | null {
  if (!base64) return null;
  try {
    const bin = atob(base64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

export async function mergeVoiceIntoVideo(
  video: Blob,
  voiceBytes: Uint8Array | null,
  bitsPerSecond: number,
  /** Recording length — the replay is force-stopped shortly after it (webm from
   *  MediaRecorder has Infinity duration; `ended` can never fire in old CEF). */
  durationMs: number
): Promise<Blob> {
  const segments = voiceBytes ? parseVoiceFile(voiceBytes) : [];
  if (!segments.length) return video;

  const ctx = new AudioContext();
  const buffers = await Promise.all(
    segments.map((s) => ctx.decodeAudioData(s.ogg).catch(() => null))
  );

  const videoEl = document.createElement("video");
  videoEl.src = URL.createObjectURL(video);
  videoEl.muted = true;

  try {
    await new Promise<void>((resolve, reject) => {
      videoEl.onloadedmetadata = () => resolve();
      videoEl.onerror = () => reject(new Error("video load failed"));
    });

    const dest = ctx.createMediaStreamDestination();
    const videoStream = (videoEl as HTMLVideoElement & { captureStream: () => MediaStream }).captureStream();
    const combined = new MediaStream([...videoStream.getVideoTracks(), ...dest.stream.getAudioTracks()]);

    const recorder = new MediaRecorder(combined, {
      mimeType: "video/webm; codecs=vp8",
      videoBitsPerSecond: bitsPerSecond,
    });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    const stopped = new Promise<Blob>((resolve) => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: "video/webm" }));
    });

    await videoEl.play();
    recorder.start(1000);
    const t0 = ctx.currentTime + 0.05;
    segments.forEach((seg, i) => {
      const buffer = buffers[i];
      if (!buffer) return;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(dest);
      source.start(t0 + seg.tMs / 1000);
    });

    await new Promise<void>((resolve) => {
      videoEl.onended = () => resolve();
      setTimeout(resolve, durationMs + 1500);
    });
    recorder.stop();
    return await stopped;
  } catch {
    return video;
  } finally {
    URL.revokeObjectURL(videoEl.src);
    void ctx.close();
  }
}
