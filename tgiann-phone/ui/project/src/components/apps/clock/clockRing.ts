import store from "@/app/store";
import { startLoop, stopLoop } from "@/lib/sound";
import { clockApi } from "@/components/apps/clock/clockApi";
import { getClock, setClock } from "@/components/apps/clock/clockStore";
import { startTimer } from "@/components/apps/clock/clockActions";
import type { ClockRing } from "@/components/apps/clock/clockTypes";

const LOOP = "clock";
let silenceTimer: number | null = null;

/** Alarm or finished timer: loops its tone at the alarm volume (Do Not Disturb does not silence it) and lifts the phone. */
export function startRing(ring: ClockRing) {
  if (silenceTimer !== null) window.clearTimeout(silenceTimer);
  setClock({ ring });
  startLoop(LOOP, ring.sound, store.getState().settings.volumes.alarm);
  clockApi.ringing(true);
  silenceTimer = window.setTimeout(stopRing, getClock().config.ringSeconds * 1000);
}

/** A ring-once alarm turns itself off once it is stopped (a snooze keeps it waiting). */
export function stopRing() {
  if (silenceTimer !== null) {
    window.clearTimeout(silenceTimer);
    silenceTimer = null;
  }
  stopLoop(LOOP);
  const { ring, alarms, snoozes } = getClock();
  if (!ring) return;
  if (ring.kind === "alarm" && !snoozes[ring.alarmId] && alarms.some((a) => a.id === ring.alarmId && a.days === 0 && a.enabled)) {
    setClock({ ring: null, alarms: alarms.map((a) => (a.id === ring.alarmId ? { ...a, enabled: false } : a)) });
    clockApi.save("alarms");
  } else {
    setClock({ ring: null });
  }
  clockApi.ringing(false);
}

export function snoozeRing() {
  const { ring, snoozes, config } = getClock();
  if (ring?.kind === "alarm" && ring.snooze) {
    setClock({ snoozes: { ...snoozes, [ring.alarmId]: Date.now() + config.snoozeMinutes * 60000 } });
  }
  stopRing();
}

export function repeatRing() {
  const { ring } = getClock();
  if (ring?.kind === "timer") startTimer(ring.duration / 1000, ring.label);
  stopRing();
}

/** Answer / decline keys while the phone is pocketed: answer snoozes (repeats a timer), decline stops. */
export function ringKey(action: "accept" | "decline") {
  const { ring } = getClock();
  if (!ring) return;
  if (action === "decline") stopRing();
  else if (ring.kind === "alarm") snoozeRing();
  else repeatRing();
}
