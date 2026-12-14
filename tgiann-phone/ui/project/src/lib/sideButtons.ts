import { useEffect, useRef } from "react";
import store from "@/app/store";
import { setVolume, type VolumeKey } from "@/store/settingsSlice";
import { pushSettings } from "@/components/apps/settings/useSyncSettings";
import { showVolume } from "@/lib/volumeHud";

/* Volume buttons: the app in front may take them over (camera shutter), otherwise they move the media volume, or the
   ringtone volume when "Change with Buttons" is on. */

/** phone volume has 16 steps. */
const STEPS = 16;
const SAVE_DELAY_MS = 800;

type VolumeHandler = (dir: 1 | -1) => boolean;

const handlers: { current: VolumeHandler }[] = [];
let saveTimer = 0;

function saveSoon() {
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(pushSettings, SAVE_DELAY_MS);
}

export function volumeButtonsKey(): VolumeKey {
  return store.getState().settings.volumeButtonsRinger ? "ringtone" : "media";
}

/** Sets a volume from the slider (0-1), shows it and saves it a moment later. */
export function setVolumeFromHud(key: VolumeKey, value: number) {
  const next = Math.min(1, Math.max(0, value));
  store.dispatch(setVolume({ key, value: next }));
  showVolume(key, next);
  saveSoon();
}

export function stepVolume(dir: 1 | -1) {
  const key = volumeButtonsKey();
  const current = store.getState().settings.volumes[key];
  const next = Math.min(STEPS, Math.max(0, Math.round(current * STEPS) + dir)) / STEPS;
  if (next === current) {
    showVolume(key, current, dir);
    return;
  }
  store.dispatch(setVolume({ key, value: next }));
  showVolume(key, next);
  saveSoon();
}

/** One press of a volume button. The newest handler that takes it wins; true = an app took it. */
export function pressVolume(dir: 1 | -1): boolean {
  for (let i = handlers.length - 1; i >= 0; i--) if (handlers[i].current(dir)) return true;
  stepVolume(dir);
  return false;
}

/** Lets a screen use the volume buttons while it is mounted (return true to take the press). */
export function useVolumeButtonHandler(handler: VolumeHandler, enabled = true) {
  const ref = useRef(handler);
  useEffect(() => {
    ref.current = handler;
  });
  useEffect(() => {
    if (!enabled) return;
    const entry = { current: (dir: 1 | -1) => ref.current(dir) };
    handlers.push(entry);
    return () => {
      handlers.splice(handlers.indexOf(entry), 1);
    };
  }, [enabled]);
}
