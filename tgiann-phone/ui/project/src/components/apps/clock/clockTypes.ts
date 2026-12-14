export type ClockTab = "alarm" | "world" | "stopwatch" | "timer";

export type ClockSection = "alarms" | "cities" | "presets" | "timer" | "stopwatch" | "prefs";

export interface ClockAlarm {
  id: string;
  hour: number;
  minute: number;
  /** Repeat weekdays as bits, bit 0 = Sunday; 0 = rings once. */
  days: number;
  label: string;
  sound: string;
  snooze: boolean;
  enabled: boolean;
}

export interface ClockPreset {
  id: string;
  label: string;
  seconds: number;
}

export interface ClockTimer {
  status: "running" | "paused";
  /** Full length in ms. */
  duration: number;
  /** Epoch ms the running timer ends. */
  endsAt?: number;
  /** Ms left while paused. */
  remaining?: number;
  label: string;
}

export interface ClockStopwatch {
  status: "running" | "paused";
  /** Epoch ms the current run started. */
  startedAt?: number;
  /** Ms counted before the current run. */
  elapsed: number;
  /** Finished lap lengths in ms, oldest first. */
  laps: number[];
}

export interface ClockSound {
  id: string;
  label: string;
}

export interface ClockConfig {
  snoozeMinutes: number;
  ringSeconds: number;
  maxAlarms: number;
  maxCities: number;
  maxPresets: number;
  sounds: ClockSound[];
}

export interface ClockPrefs {
  timerSound: string;
}

/** Lua `clockState` push / clockGet answer; false = no signed-in phone. */
export interface ClockStatePayload {
  config: ClockConfig;
  alarms: ClockAlarm[];
  cities: string[];
  presets: ClockPreset[];
  timer: ClockTimer | false;
  stopwatch: ClockStopwatch | false;
  prefs: ClockPrefs;
}

export type ClockRing =
  | { kind: "alarm"; alarmId: string; label: string; hour: number; minute: number; snooze: boolean; sound: string }
  | { kind: "timer"; label: string; duration: number; sound: string };

export type ClockSheet = { kind: "alarm"; id: string | null } | { kind: "city" } | { kind: "preset" } | { kind: "timerSound" } | null;
