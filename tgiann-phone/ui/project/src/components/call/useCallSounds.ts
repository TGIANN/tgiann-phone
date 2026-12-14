import { useEffect, useRef } from "react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { fetchNui } from "@/lib/nui";
import { dismissLocalCall } from "@/store/activeCallSlice";
import { defaultRingtone, playSound, playSoundOnce, ringtoneOf, startLoop, stopLoop } from "@/lib/sound";
import { resolveCallSound } from "@/lib/callSounds";
import type { CallSoundKey } from "@/types/phone";

const LOOP = "call";
/** Do Not Disturb repeated calls: a second call from the same number this soon rings. */
const REPEAT_MS = 3 * 60_000;
/** Last incoming ring per number (repeated calls). */
const lastRing = new Map<string, number>();
/** Failed call: the operator message ends the screen; hard stop if the file is missing. */
const OPERATOR_MAX_MS = 9000;
const SILENT_FAIL_MS = 2000;
/** Voicemail greeting + tone: recording starts no later than this even if a file is missing. */
const GREETING_MAX_MS = 12000;

/** The phone's audio cues, like a real handset: ringtone on incoming rings,
 *  ringback while the other side rings, a short connect tick when it picks up,
 *  the three-beep hang-up tone, the busy tone when rejected, and the operator
 *  voice when the network could not place the call. Do Not Disturb keeps the
 *  incoming ring silent unless its settings let the caller through. Each cue follows config.calls.sounds; a cue that is
 *  off is skipped and its flow step continues right away. */
export function useCallSounds() {
  const dispatch = useAppDispatch();
  const call = useAppSelector((s) => s.activeCall.call);
  const doNotDisturb = useAppSelector((s) => s.settings.doNotDisturb);
  const allowCalls = useAppSelector((s) => s.settings.dndAllowCalls);
  const repeatedCalls = useAppSelector((s) => s.settings.dndRepeatedCalls);
  const contacts = useAppSelector((s) => s.contacts.contacts);
  const ringVolume = useAppSelector((s) => s.settings.volumes.ringtone);
  const sounds = useAppSelector((s) => s.phone.callSounds);
  const status = call?.status ?? null;
  const direction = call?.direction ?? null;
  const owner = call?.invite?.by ?? call?.owner;
  const endReason = call?.endReason ?? null;
  const failReason = call?.failReason ?? null;
  const callId = call?.id ?? null;
  const greeting = status === "voicemail" && call?.voicemail?.recording !== true;
  const prevStatus = useRef<string | null>(null);

  useEffect(() => {
    const cue = (key: CallSoundKey) => resolveCallSound(sounds, key, ringVolume);
    const play = (key: CallSoundKey) => {
      const sound = cue(key);
      if (sound) playSound(sound.file, sound.volume);
    };

    if (status === "ringing") {
      if (direction === "incoming") {
        const now = Date.now();
        const repeated = owner !== undefined && now - (lastRing.get(owner) ?? 0) < REPEAT_MS;
        if (owner) lastRing.set(owner, now);
        const favorite = contacts.some((c) => c.number === owner && c.favorite);
        // Do Not Disturb lets through who the player allowed, and the same caller trying again
        const rings = !doNotDisturb || allowCalls === "everyone" || (allowCalls === "favorites" && favorite) || (repeatedCalls && repeated);
        if (rings && sounds.ringtone.active) startLoop(LOOP, ringtoneOf(owner), ringVolume * sounds.ringtone.volume, defaultRingtone());
      } else {
        const ringback = cue("ringback");
        if (ringback) startLoop(LOOP, ringback.file, ringback.volume);
      }
    } else {
      stopLoop(LOOP);
    }

    if (status === "active" && prevStatus.current === "ringing") play("connect");

    if (status === "ended" && prevStatus.current !== "ended") {
      const rejected = endReason === "declined" || endReason === "noAnswer" || endReason === "taken";
      if (rejected && direction === "outgoing") play("busy");
      else if (endReason !== "missed") play("ended");
    }

    let stopOperator: (() => void) | null = null;
    let fallback: number | null = null;
    if (status === "failed") {
      const finish = () => {
        if (fallback !== null) window.clearTimeout(fallback);
        dispatch(dismissLocalCall());
      };
      const operator = cue(failReason === "busy" ? "operatorBusy" : "operatorUnavailable");
      if (operator) {
        stopOperator = playSoundOnce(operator.file, operator.volume, finish);
        fallback = window.setTimeout(finish, OPERATOR_MAX_MS);
      } else {
        fallback = window.setTimeout(finish, SILENT_FAIL_MS);
      }
    }

    // Answering machine: greeting, then the tone, then Lua starts capturing the message
    let stopGreeting: (() => void) | null = null;
    let greetingFallback: number | null = null;
    if (greeting) {
      let done = false;
      const record = () => {
        if (done) return;
        done = true;
        if (greetingFallback !== null) window.clearTimeout(greetingFallback);
        fetchNui("callVoicemailRecord").catch(() => {});
      };
      const step = (key: CallSoundKey, next: () => void) => {
        const sound = cue(key);
        if (sound) stopGreeting = playSoundOnce(sound.file, sound.volume, next);
        else next();
      };
      step("voicemailGreeting", () => step("voicemailBeep", record));
      if (!done) greetingFallback = window.setTimeout(record, GREETING_MAX_MS);
    }

    prevStatus.current = status;
    return () => {
      if (status === "ringing") stopLoop(LOOP);
      stopOperator?.();
      if (fallback !== null) window.clearTimeout(fallback);
      stopGreeting?.();
      if (greetingFallback !== null) window.clearTimeout(greetingFallback);
    };
  }, [status, direction, owner, endReason, failReason, callId, greeting, doNotDisturb, allowCalls, repeatedCalls, contacts, ringVolume, sounds, dispatch]);
}
