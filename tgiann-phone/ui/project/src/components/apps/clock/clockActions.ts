import { clockApi } from "@/components/apps/clock/clockApi";
import { getClock, newClockId, setClock, withoutSnooze } from "@/components/apps/clock/clockStore";
import type { ClockAlarm, ClockStopwatch } from "@/components/apps/clock/clockTypes";

const MAX_TIMER_MS = 86399000;
const MAX_LAPS = 200;

export function saveAlarm(alarm: ClockAlarm) {
  const { alarms, snoozes, config } = getClock();
  const exists = alarms.some((a) => a.id === alarm.id);
  if (!exists && alarms.length >= config.maxAlarms) return;
  const next = exists ? alarms.map((a) => (a.id === alarm.id ? alarm : a)) : [...alarms, alarm];
  setClock({ alarms: next, snoozes: withoutSnooze(snoozes, alarm.id) });
  clockApi.save("alarms");
}

export function deleteAlarm(id: string) {
  const { alarms, snoozes } = getClock();
  setClock({ alarms: alarms.filter((a) => a.id !== id), snoozes: withoutSnooze(snoozes, id) });
  clockApi.save("alarms");
}

export function setAlarmEnabled(id: string, enabled: boolean) {
  const { alarms, snoozes } = getClock();
  setClock({ alarms: alarms.map((a) => (a.id === id ? { ...a, enabled } : a)), snoozes: enabled ? snoozes : withoutSnooze(snoozes, id) });
  clockApi.save("alarms");
}

export function setAllAlarms(enabled: boolean) {
  setClock({ alarms: getClock().alarms.map((a) => ({ ...a, enabled })), snoozes: enabled ? getClock().snoozes : {} });
  clockApi.save("alarms");
}

export function addCity(id: string) {
  const { cities, config } = getClock();
  if (cities.includes(id) || cities.length >= config.maxCities) return;
  setClock({ cities: [...cities, id] });
  clockApi.save("cities");
}

export function removeCity(id: string) {
  setClock({ cities: getClock().cities.filter((c) => c !== id) });
  clockApi.save("cities");
}

export function moveCity(id: string, dir: -1 | 1) {
  const cities = [...getClock().cities];
  const from = cities.indexOf(id);
  const to = from + dir;
  if (from < 0 || to < 0 || to >= cities.length) return;
  [cities[from], cities[to]] = [cities[to], cities[from]];
  setClock({ cities });
  clockApi.save("cities");
}

export function addPreset(label: string, seconds: number) {
  const { presets, config } = getClock();
  if (seconds <= 0 || presets.length >= config.maxPresets) return;
  setClock({ presets: [...presets, { id: newClockId(), label: label.trim(), seconds }] });
  clockApi.save("presets");
}

export function deletePreset(id: string) {
  setClock({ presets: getClock().presets.filter((p) => p.id !== id) });
  clockApi.save("presets");
}

export function setTimerSound(id: string) {
  setClock({ prefs: { ...getClock().prefs, timerSound: id } });
  clockApi.save("prefs");
}

export function startTimer(seconds: number, label = "") {
  const duration = Math.min(MAX_TIMER_MS, Math.max(1000, Math.round(seconds) * 1000));
  setClock({ timer: { status: "running", duration, endsAt: Date.now() + duration, label } });
  clockApi.save("timer");
}

export function pauseTimer() {
  const { timer } = getClock();
  if (timer?.status !== "running" || timer.endsAt === undefined) return;
  setClock({ timer: { ...timer, status: "paused", remaining: Math.max(0, timer.endsAt - Date.now()), endsAt: undefined } });
  clockApi.save("timer");
}

export function resumeTimer() {
  const { timer } = getClock();
  if (timer?.status !== "paused") return;
  setClock({ timer: { ...timer, status: "running", endsAt: Date.now() + (timer.remaining ?? 0), remaining: undefined } });
  clockApi.save("timer");
}

/** +1 minute on a running or paused timer (its full length grows too, so the ring keeps its proportion). */
export function extendTimer(ms: number) {
  const { timer } = getClock();
  if (!timer) return;
  const duration = Math.min(MAX_TIMER_MS, timer.duration + ms);
  if (timer.status === "running") setClock({ timer: { ...timer, duration, endsAt: (timer.endsAt ?? Date.now()) + ms } });
  else setClock({ timer: { ...timer, duration, remaining: (timer.remaining ?? 0) + ms } });
  clockApi.save("timer");
}

export function cancelTimer() {
  setClock({ timer: null });
  clockApi.save("timer");
}

export const timerLeft = (timer: { status: string; endsAt?: number; remaining?: number }, now = Date.now()) =>
  Math.max(0, timer.status === "running" ? (timer.endsAt ?? now) - now : (timer.remaining ?? 0));

export const stopwatchElapsed = (sw: ClockStopwatch | null, now = Date.now()) =>
  !sw ? 0 : sw.elapsed + (sw.status === "running" && sw.startedAt !== undefined ? Math.max(0, now - sw.startedAt) : 0);

export function startStopwatch() {
  const sw = getClock().stopwatch;
  setClock({ stopwatch: { status: "running", startedAt: Date.now(), elapsed: sw?.elapsed ?? 0, laps: sw?.laps ?? [] } });
  clockApi.save("stopwatch");
}

export function pauseStopwatch() {
  const sw = getClock().stopwatch;
  if (sw?.status !== "running") return;
  setClock({ stopwatch: { status: "paused", elapsed: stopwatchElapsed(sw), laps: sw.laps } });
  clockApi.save("stopwatch");
}

export function lapStopwatch() {
  const sw = getClock().stopwatch;
  if (sw?.status !== "running" || sw.laps.length >= MAX_LAPS) return;
  const total = stopwatchElapsed(sw);
  const done = sw.laps.reduce((sum, lap) => sum + lap, 0);
  setClock({ stopwatch: { ...sw, laps: [...sw.laps, total - done] } });
  clockApi.save("stopwatch");
}

export function resetStopwatch() {
  setClock({ stopwatch: null });
  clockApi.save("stopwatch");
}
