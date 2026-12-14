import { useSyncExternalStore } from "react";
import { healthApi, liveToday, standCount, type HealthGoals } from "@/components/apps/health/healthApi";

const DAY_MS = 60000;
const HEART_MS = 3000;

/** Today at a glance for widgets: rings, steps and the live heart rate. */
export interface HealthGlance {
  kcal: number;
  exercise: number;
  stand: number;
  steps: number;
  hrRest: number;
  heartRate: number;
  goals: HealthGoals | null;
}

let state: HealthGlance = { kcal: 0, exercise: 0, stand: 0, steps: 0, hrRest: 0, heartRate: 0, goals: null };
const listeners = new Set<() => void>();
let heartWatchers = 0;
let dayTimer: number | null = null;
let heartTimer: number | null = null;

function emit(patch: Partial<HealthGlance>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

const loadDay = () =>
  void healthApi.get(1).then((res) => {
    if (!res) return;
    const today = liveToday(res);
    emit({ kcal: today.kcal, exercise: today.exercise, stand: standCount(today.standHours), steps: today.steps, hrRest: today.hrRest, goals: res.goals });
  });

const loadHeart = () => void healthApi.live().then((res) => res && emit({ heartRate: res.heartRate }));

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (dayTimer === null) {
    loadDay();
    dayTimer = window.setInterval(loadDay, DAY_MS);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && dayTimer !== null) {
      window.clearInterval(dayTimer);
      dayTimer = null;
    }
  };
}

function subscribeHeart(listener: () => void) {
  const off = subscribe(listener);
  heartWatchers++;
  if (heartTimer === null) {
    loadHeart();
    heartTimer = window.setInterval(loadHeart, HEART_MS);
  }
  return () => {
    off();
    heartWatchers--;
    if (heartWatchers === 0 && heartTimer !== null) {
      window.clearInterval(heartTimer);
      heartTimer = null;
    }
  };
}

/** Today's rings and steps, loaded once a minute while any widget shows them. */
export function useHealthGlance(): HealthGlance {
  return useSyncExternalStore(subscribe, () => state);
}

/** Same, plus the heart rate every few seconds. */
export function useHealthGlanceWithHeart(): HealthGlance {
  return useSyncExternalStore(subscribeHeart, () => state);
}
