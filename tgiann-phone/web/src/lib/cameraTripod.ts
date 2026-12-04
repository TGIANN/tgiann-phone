import { useSyncExternalStore } from "react";
import { fetchNui } from "@/lib/nui";

/* The phone camera set down on a tripod (tgiann-phone-lib): one state for the Camera app and video calls. The selfie
   stick below works the same way. */

interface TripodState {
  on: boolean;
  enabled: boolean;
}

let state: TripodState = { on: false, enabled: true };
const subscribers = new Set<() => void>();

function update(next: Partial<TripodState>) {
  state = { ...state, ...next };
  subscribers.forEach((fn) => fn());
}

window.addEventListener("message", (event: MessageEvent<{ action?: string; data?: Partial<TripodState> | null }>) => {
  if (event.data?.action !== "cameraTripod") return;
  const data = event.data.data ?? {};
  update({ on: data.on === true, enabled: data.enabled !== false });
});

export async function toggleTripod() {
  const res = await fetchNui<{ on?: boolean } | null>("cameraTripod", undefined, { mockData: { on: !state.on } }).catch(() => null);
  if (res) update({ on: res.on === true });
}

export function useTripod() {
  return useSyncExternalStore(
    (fn) => {
      subscribers.add(fn);
      return () => {
        subscribers.delete(fn);
      };
    },
    () => state,
  );
}

/* The selfie stick of the front lens (tgiann-phone-lib): level 0 = none, each press makes it one step longer. */

const STICK_LEVELS = 3;

interface StickState {
  level: number;
  enabled: boolean;
}

let stick: StickState = { level: 0, enabled: false };
const stickSubscribers = new Set<() => void>();

function updateStick(next: Partial<StickState>) {
  stick = { ...stick, ...next };
  stickSubscribers.forEach((fn) => fn());
}

window.addEventListener("message", (event: MessageEvent<{ action?: string; data?: Partial<StickState> | null }>) => {
  if (event.data?.action !== "cameraStick") return;
  const data = event.data.data ?? {};
  updateStick({ level: typeof data.level === "number" ? data.level : 0, enabled: data.enabled === true });
});

/** One step longer (and away after the longest), or one step shorter (`-1`, the right click). */
export async function stepStick(dir: 1 | -1 = 1) {
  if (dir === -1 && stick.level === 0) return;
  const next = dir === -1 ? stick.level - 1 : (stick.level + 1) % (STICK_LEVELS + 1);
  const res = await fetchNui<{ level?: number } | null>("cameraStick", { step: dir }, { mockData: { level: next } }).catch(() => null);
  if (res) updateStick({ level: typeof res.level === "number" ? res.level : 0 });
}

/** Right click on the stick button: one step shorter (the menu stays shut). */
export function shortenStick(e: { preventDefault: () => void }) {
  e.preventDefault();
  void stepStick(-1);
}

/** Tooltip key of the stick button: what the next press does. */
export function stickLabel(level: number) {
  if (level === 0) return "UI_CAMERA_STICK_OUT";
  return level >= STICK_LEVELS ? "UI_CAMERA_STICK_AWAY" : "UI_CAMERA_STICK_LONGER";
}

/** Full tooltip of the stick button: the press, and the right click once it is out. */
export function stickTooltip(level: number, t: (key: string) => string) {
  return level > 0 ? `${t(stickLabel(level))} · ${t("UI_CAMERA_STICK_SHORTER")}` : t(stickLabel(level));
}

export function useStick() {
  return useSyncExternalStore(
    (fn) => {
      stickSubscribers.add(fn);
      return () => {
        stickSubscribers.delete(fn);
      };
    },
    () => stick,
  );
}
