/** What streamer mode hides while it is on (each one the player can turn off). */
export const STREAMER_HIDES = ["photos", "numbers", "notifications", "messages", "emails", "bank", "location"] as const;
export type StreamerHide = (typeof STREAMER_HIDES)[number];

export interface StreamerMode extends Record<StreamerHide, boolean> {
  on: boolean;
}

export const DEFAULT_STREAMER: StreamerMode = { on: false, photos: true, numbers: true, notifications: true, messages: true, emails: true, bank: true, location: true };

/** Saved streamer settings; unknown or missing keys fall back to the defaults. */
export function readStreamer(raw: unknown): StreamerMode {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const out = { ...DEFAULT_STREAMER };
  for (const key of ["on", ...STREAMER_HIDES] as const) if (typeof r[key] === "boolean") out[key] = r[key] as boolean;
  return out;
}
