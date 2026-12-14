import { calendarLocale } from "@/components/apps/calendar/calendarFormat";

/** "00:00:39" — recorder timer and list durations. */
export function formatVoiceDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/** "00:07" — playback position, hours only when the clip needs them. */
export function formatVoicePosition(ms: number, durationMs: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  if (durationMs >= 3_600_000) return formatVoiceDuration(ms);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/** "15 Feb 2026". */
export function formatVoiceDate(ms: number): string {
  return new Date(ms).toLocaleDateString(calendarLocale(), { day: "2-digit", month: "short", year: "numeric" });
}

/** "12:20pm". */
export function formatVoiceClock(ms: number): string {
  return new Date(ms).toLocaleTimeString(calendarLocale(), { hour: "2-digit", minute: "2-digit", hour12: true }).toLowerCase().replace(/\s/g, "");
}

/** Waveform ruler label: "00:02". */
export function formatRulerTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/** Player key of a saved memo. */
export const memoKey = (id: number) => `memo:${id}`;
