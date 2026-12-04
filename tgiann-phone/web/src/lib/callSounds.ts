import type { CallSoundEntry, CallSoundKey, CallSoundsMeta } from "@/types/phone";

/** Same values as config.calls.sounds ships with (browser dev mode, missing keys). */
export const DEFAULT_CALL_SOUNDS: CallSoundsMeta = {
  ringtone: { active: true, volume: 1 },
  ringback: { active: true, file: "ringback", volume: 0.6 },
  connect: { active: true, file: "call_connect", volume: 0.5 },
  ended: { active: true, file: "call_end", volume: 0.5 },
  busy: { active: true, file: "busy", volume: 0.6 },
  operatorBusy: { active: true, file: "operator_busy", volume: 0.7 },
  operatorUnavailable: { active: true, file: "operator_unavailable", volume: 0.7 },
  voicemailGreeting: { active: true, file: "operator_voicemail", volume: 0.7 },
  voicemailBeep: { active: true, file: "voicemail_beep", volume: 0.6 },
};

const FILE_NAME = /^[\w-]+$/;
const KEYS = Object.keys(DEFAULT_CALL_SOUNDS).filter((k) => k !== "ringtone") as CallSoundKey[];

function mergeEntry(entry: Partial<CallSoundEntry> | undefined, fallback: CallSoundEntry): CallSoundEntry {
  return {
    active: entry?.active !== false,
    file: typeof entry?.file === "string" && FILE_NAME.test(entry.file) ? entry.file : fallback.file,
    volume: typeof entry?.volume === "number" ? entry.volume : fallback.volume,
  };
}

export function mergeCallSounds(p: Partial<CallSoundsMeta>): CallSoundsMeta {
  const ring = p.ringtone;
  const out = {
    ringtone: { active: ring?.active !== false, volume: typeof ring?.volume === "number" ? ring.volume : DEFAULT_CALL_SOUNDS.ringtone.volume },
  } as CallSoundsMeta;
  for (const key of KEYS) out[key] = mergeEntry(p[key], DEFAULT_CALL_SOUNDS[key]);
  return out;
}

/** File + final volume for a call sound, null when it is off or silent (callers skip straight to the next step). */
export function resolveCallSound(sounds: CallSoundsMeta, key: CallSoundKey, ringVolume: number): { file: string; volume: number } | null {
  const entry = sounds[key];
  if (!entry?.active) return null;
  const volume = ringVolume * entry.volume;
  return volume > 0 ? { file: entry.file, volume } : null;
}
