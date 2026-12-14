import { notifOptionsOf } from "@/lib/notifOptions";
import store from "@/app/store";
import type { PhoneNotification } from "@/store/notifSlice";
import { isChatClickData } from "@/lib/chatApps";
import { resourceFile } from "@/lib/resourceFile";
import { demoSoundsOn } from "@/demo/demoFlags";

/** Sound files live in the resource's sounds/ folder (customer-replaceable), served next to the NUI page. */
const soundUrl = (name: string) => resourceFile(`sounds/${name}.ogg`);

/** The website demo starts silent (its menu turns sounds on); always true in game. */
const audible = (volume: number) => volume > 0 && (!__PHONE_MOCK__ || demoSoundsOn());

export function playSound(name: string, volume: number) {
  if (!audible(volume)) return;
  const audio = new Audio(soundUrl(name));
  audio.volume = Math.min(1, volume);
  audio.play().catch(() => {});
}

/** Plays once and reports the end (operator messages that hold a screen open). Returns a stop function. */
export function playSoundOnce(name: string, volume: number, onEnded: () => void): () => void {
  if (!audible(volume)) {
    onEnded();
    return () => {};
  }
  const audio = new Audio(soundUrl(name));
  audio.volume = Math.min(1, volume);
  audio.onended = onEnded;
  audio.onerror = onEnded;
  audio.play().catch(onEnded);
  return () => {
    audio.onended = null;
    audio.pause();
    audio.src = "";
  };
}

/** One looping sound at a time per slot (ringtone, ringback); starting another replaces it. */
const loops = new Map<string, HTMLAudioElement>();

/** fallback: played instead when the file is missing or can not play (a tone removed from the config, a bad custom file). */
export function startLoop(slot: string, name: string, volume: number, fallback?: string) {
  stopLoop(slot);
  if (!audible(volume)) return;
  const audio = new Audio(soundUrl(name));
  audio.loop = true;
  audio.volume = Math.min(1, volume);
  const failed = () => {
    if (loops.get(slot) !== audio) return;
    if (fallback && fallback !== name) startLoop(slot, fallback, volume);
  };
  audio.onerror = failed;
  audio.play().catch((err: unknown) => {
    // an aborted play (the loop was stopped or replaced) is not a failure
    if (!(err instanceof DOMException && err.name === "AbortError")) failed();
  });
  loops.set(slot, audio);
}

export function stopLoop(slot: string) {
  const audio = loops.get(slot);
  if (!audio) return;
  audio.pause();
  audio.src = "";
  loops.delete(slot);
}

/** Message tone for an address: the contact's own pick, else the first configured tone. */
function textToneOf(address: string | undefined): string {
  const s = store.getState();
  const contact = address ? s.contacts.contacts.find((c) => c.number === address) : undefined;
  return contact?.texttoneId || s.phone.textTones[0]?.id || "notification";
}

/** The ringtone every phone falls back to: the first configured one. */
export function defaultRingtone(): string {
  return store.getState().phone.ringtones[0]?.id || "ringing";
}

/** Ringtone for a caller: the contact's own pick, else the phone's, else the first configured. A pick the server
    no longer lists (removed or renamed in the config) is skipped. */
export function ringtoneOf(number: string | undefined): string {
  const s = store.getState();
  const known = (id: string | undefined) => !!id && (s.phone.ringtones.length === 0 || s.phone.ringtones.some((r) => r.id === id));
  const contact = number ? s.contacts.contacts.find((c) => c.number === number) : undefined;
  if (known(contact?.ringtoneId)) return contact!.ringtoneId!;
  if (known(s.settings.ringtoneId)) return s.settings.ringtoneId!;
  return defaultRingtone();
}

/** Incoming notification: chat notifications ring the sender's text tone, everything else the generic chime. */
export function playNotificationSound(notif: PhoneNotification) {
  const s = store.getState();
  if (s.settings.doNotDisturb || !notifOptionsOf(s, notif.app).sound) return;
  const name = isChatClickData(notif.clickData) ? textToneOf(notif.clickData.address) : "notification";
  playSound(name, s.settings.volumes.notification);
}

/** Message landed in the conversation the player is looking at (no notification for it). */
export function playMessageReceived(address: string) {
  const s = store.getState();
  if (s.settings.doNotDisturb) return;
  playSound(textToneOf(address), s.settings.volumes.notification * 0.7);
}

export function playMessageSent() {
  playSound("message_sent", store.getState().settings.volumes.notification * 0.6);
}
