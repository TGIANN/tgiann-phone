import { clockApi } from "@/components/apps/clock/clockApi";
import { getClock, setClock, subscribeClock, withoutSnooze } from "@/components/apps/clock/clockStore";
import { nextAlarmAt } from "@/components/apps/clock/clockFormat";
import { startRing } from "@/components/apps/clock/clockRing";

/** Long waits are split so a changed system clock or a sleeping PC is caught within this. */
const MAX_WAIT_MS = 30000;
/** A timeout may land a little early; this close counts as due. */
const EARLY_MS = 250;
/** A timer that ended while the phone was away still rings if it ended this recently. */
const LATE_TIMER_MS = 60000;

interface Due {
  at: number;
  fire: () => void;
}

let handle: number | null = null;
let firedUpTo = 0;

function fireAlarm(id: string) {
  const { alarms, snoozes } = getClock();
  const alarm = alarms.find((a) => a.id === id);
  if (!alarm?.enabled) return;
  setClock({ snoozes: withoutSnooze(snoozes, id) });
  startRing({ kind: "alarm", alarmId: id, label: alarm.label, hour: alarm.hour, minute: alarm.minute, snooze: alarm.snooze, sound: alarm.sound });
}

function fireTimer() {
  const { timer, prefs } = getClock();
  if (!timer) return;
  setClock({ timer: null });
  clockApi.save("timer");
  startRing({ kind: "timer", label: timer.label, duration: timer.duration, sound: prefs.timerSound });
}

function nextDue(from: number): Due | null {
  const { alarms, snoozes, timer } = getClock();
  let best: Due | null = null;
  const consider = (at: number, fire: () => void) => {
    if (at > from && (best === null || at < best.at)) best = { at, fire };
  };
  for (const alarm of alarms) {
    if (!alarm.enabled) continue;
    consider(nextAlarmAt(alarm, from), () => fireAlarm(alarm.id));
    const snooze = snoozes[alarm.id];
    if (snooze) consider(snooze, () => fireAlarm(alarm.id));
  }
  if (timer?.status === "running" && timer.endsAt !== undefined) consider(timer.endsAt, fireTimer);
  return best;
}

/** A running timer loaded after it already ended: rings when it just ended, is dropped when it ended long ago. */
function settleOverdueTimer(now: number) {
  const { timer } = getClock();
  if (timer?.status !== "running" || timer.endsAt === undefined || timer.endsAt > now) return false;
  if (now - timer.endsAt <= LATE_TIMER_MS) {
    fireTimer();
  } else {
    setClock({ timer: null });
    clockApi.save("timer");
  }
  return true;
}

function arm() {
  if (handle !== null) {
    window.clearTimeout(handle);
    handle = null;
  }
  if (!getClock().loaded) return;
  const now = Date.now();
  if (settleOverdueTimer(now)) return;
  const due = nextDue(Math.max(now, firedUpTo));
  if (!due) return;
  const target = due;
  handle = window.setTimeout(() => {
    handle = null;
    if (Date.now() >= target.at - EARLY_MS) {
      firedUpTo = target.at;
      target.fire();
    }
    arm();
  }, Math.min(Math.max(0, target.at - now), MAX_WAIT_MS));
}

let started = false;

/** Runs for the whole session (the phone does not need to be out): alarms and timers ring on their own. */
export function startClockScheduler() {
  if (started) return;
  started = true;
  subscribeClock(arm);
  arm();
}
