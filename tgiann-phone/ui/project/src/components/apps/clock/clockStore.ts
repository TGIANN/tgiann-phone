import { useSyncExternalStore } from "react";
import type { ClockAlarm, ClockConfig, ClockPreset, ClockPrefs, ClockRing, ClockSheet, ClockStatePayload, ClockStopwatch, ClockTab, ClockTimer } from "@/components/apps/clock/clockTypes";

export interface ClockState {
  /** A signed-in phone's clock arrived; nothing rings before that. */
  loaded: boolean;
  config: ClockConfig;
  alarms: ClockAlarm[];
  cities: string[];
  presets: ClockPreset[];
  timer: ClockTimer | null;
  stopwatch: ClockStopwatch | null;
  prefs: ClockPrefs;
  /** Alarm id -> epoch ms its snooze ends. */
  snoozes: Record<string, number>;
  ring: ClockRing | null;
  tab: ClockTab;
  sheet: ClockSheet;
  /** List edit mode of the current tab (remove / reorder controls). */
  editing: boolean;
}

export const DEFAULT_CLOCK_CONFIG: ClockConfig = {
  snoozeMinutes: 9,
  ringSeconds: 300,
  maxAlarms: 10,
  maxCities: 10,
  maxPresets: 12,
  sounds: [{ id: "clock_radar", label: "Radar" }],
};

let state: ClockState = {
  loaded: false,
  config: DEFAULT_CLOCK_CONFIG,
  alarms: [],
  cities: [],
  presets: [],
  timer: null,
  stopwatch: null,
  prefs: { timerSound: "clock_radar" },
  snoozes: {},
  ring: null,
  tab: "alarm",
  sheet: null,
  editing: false,
};

const listeners = new Set<() => void>();

export function setClock(patch: Partial<ClockState>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

export const getClock = () => state;

export const subscribeClock = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export function useClockStore<T>(select: (s: ClockState) => T): T {
  return useSyncExternalStore(subscribeClock, () => select(state));
}

/** Replaces the account's clock (false = signed out: every alarm and timer stops counting). */
export function applyClockState(payload: ClockStatePayload | false) {
  if (!payload) {
    setClock({ loaded: false, alarms: [], cities: [], presets: [], timer: null, stopwatch: null, snoozes: {}, sheet: null, editing: false });
    return;
  }
  const config = { ...DEFAULT_CLOCK_CONFIG, ...payload.config };
  if (!config.sounds?.length) config.sounds = DEFAULT_CLOCK_CONFIG.sounds;
  setClock({
    loaded: true,
    config,
    alarms: Array.isArray(payload.alarms) ? payload.alarms : [],
    cities: Array.isArray(payload.cities) ? payload.cities : [],
    presets: Array.isArray(payload.presets) ? payload.presets : [],
    timer: payload.timer || null,
    stopwatch: payload.stopwatch || null,
    prefs: payload.prefs ?? { timerSound: config.sounds[0].id },
    snoozes: {},
  });
}

/** Snooze map without one alarm. */
export function withoutSnooze(snoozes: Record<string, number>, id: string) {
  const next = { ...snoozes };
  delete next[id];
  return next;
}

export const openClockSheet = (sheet: ClockSheet) => setClock({ sheet });

export const setClockTab = (tab: ClockTab) => setClock({ tab, editing: false });

export const newClockId = () => `${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;

export const soundLabel = (config: ClockConfig, id: string) => config.sounds.find((s) => s.id === id)?.label ?? config.sounds[0]?.label ?? id;
