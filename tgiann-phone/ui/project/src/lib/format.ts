import { maskNumber, streamerHides } from "@/lib/streamer";

/** Whether digits can be a phone number: a job line (911...) of any length, else from the admin panel's shortest
 *  length (phone.numberMinLength) up to 15. */
export function isPhoneNumber(digits: string, minLength: number, fixedLines: readonly { number: string }[]): boolean {
  return (digits.length >= minLength && digits.length <= 15) || fixedLines.some((line) => line.number === digits);
}

/** Formats a raw 10-digit phone number as "(123) 456-7890". Non-10-digit input is returned as-is. */
export function formatPhoneNumber(number: string | null | undefined): string {
  if (!number) return "";
  if (streamerHides("numbers")) return maskNumber(number);
  return formatDigits(number);
}

/** "(123) 456-7890" without the streamer mode mask. */
export function formatDigits(number: string): string {
  const digits = number.replace(/\D/g, "");
  if (digits.length !== 10) return number;
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}

/** Chat day divider: "21.01.2026 • 22:12". */
export function formatChatDivider(time: number): string {
  const d = new Date(time);
  const date = `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`;
  return `${date} • ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

/** Bubble time label: "21:35". */
export function formatClock(time: number): string {
  const d = new Date(time);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

/** Full log timestamp: "12.08.26 21:35". */
export function formatLogDateTime(time: number): string {
  const d = new Date(time);
  const date = `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getFullYear() % 100).padStart(2, "0")}`;
  return `${date} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

/** Call-log style timestamp: today "16:20", yesterday the given label, older "12.08.2026". */
export function formatCallTime(time: number, yesterdayLabel: string): string {
  const date = new Date(time);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
    return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return yesterdayLabel;
  return `${String(date.getDate()).padStart(2, "0")}.${String(date.getMonth() + 1).padStart(2, "0")}.${date.getFullYear()}`;
}

/** Feed-style age: "now", "5m", "3h", "2d", then "20.11.24". */
export function relativeTime(time: number, nowLabel: string): string {
  const diffMin = Math.floor((Date.now() - time) / 60000);
  if (diffMin < 1) return nowLabel;
  if (diffMin < 60) return `${diffMin}m`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour}h`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 7) return `${diffDay}d`;
  const d = new Date(time);
  return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getFullYear() % 100).padStart(2, "0")}`;
}

/** Counter label: 999, 1.2K, 3.4M. */
export function formatCount(value: number): string {
  if (value < 1000) return String(value);
  if (value < 1_000_000) return `${(value / 1000).toFixed(value < 10_000 ? 1 : 0).replace(/\.0$/, "")}K`;
  return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
}
