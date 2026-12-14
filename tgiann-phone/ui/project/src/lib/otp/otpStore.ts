import { useSyncExternalStore } from "react";
import type { OtpSource } from "@/lib/otp/otpSources";

export type { OtpSource };

export interface OtpCode {
  /** Unique per delivery (`mail:12`, `sms:40`): the same mail from two events counts once. */
  ref: string;
  code: string;
  source: OtpSource;
  /** Raw phone number (messages), the mail's sender name or a chat address (kiwitter). */
  sender: string;
  receivedAt: number;
}

export const OTP_TTL_MS = 3 * 60 * 1000;
const MAX_CODES = 5;
const SEEN_MAX = 50;

let codes: OtpCode[] = [];
const seen: string[] = [];
const listeners = new Set<() => void>();
let expiryTimer: number | undefined;

const emit = () => listeners.forEach((l) => l());

function scheduleExpiry() {
  window.clearTimeout(expiryTimer);
  if (!codes.length) return;
  const oldest = Math.min(...codes.map((c) => c.receivedAt));
  expiryTimer = window.setTimeout(prune, Math.max(0, oldest + OTP_TTL_MS - Date.now()) + 50);
}

function prune() {
  const now = Date.now();
  const alive = codes.filter((c) => now - c.receivedAt < OTP_TTL_MS);
  if (alive.length !== codes.length) {
    codes = alive;
    emit();
  }
  scheduleExpiry();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Recent one-time codes that arrived by Messages, Mail or a social app's DMs, newest first, each kept for 3 minutes. */
export const otpStore = {
  has: (ref: string) => seen.includes(ref),
  /** Marks a delivery as handled without a code, so a later event for it does not look again. */
  markSeen: (ref: string) => {
    if (seen.includes(ref)) return;
    seen.push(ref);
    if (seen.length > SEEN_MAX) seen.shift();
  },
  add: (entry: Omit<OtpCode, "receivedAt"> & { receivedAt?: number }) => {
    if (seen.includes(entry.ref)) return;
    otpStore.markSeen(entry.ref);
    const next: OtpCode = { ...entry, receivedAt: entry.receivedAt ?? Date.now() };
    codes = [next, ...codes.filter((c) => c.code !== next.code)].slice(0, MAX_CODES);
    emit();
    scheduleExpiry();
  },
  /** The code was filled into a field: it is not offered again. */
  consume: (ref: string) => {
    if (!codes.some((c) => c.ref === ref)) return;
    codes = codes.filter((c) => c.ref !== ref);
    emit();
    scheduleExpiry();
  },
  list: () => codes,
};

export function useOtpCodes(): OtpCode[] {
  return useSyncExternalStore(subscribe, otpStore.list);
}
