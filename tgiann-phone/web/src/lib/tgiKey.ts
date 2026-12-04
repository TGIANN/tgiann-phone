import store from "@/app/store";
import { openApp, requestUnlock } from "@/store/phoneSlice";
import { setFlightMode, setTDropEnabled, setDoNotDisturb, setTheme } from "@/store/settingsSlice";
import type { ActionControl, ActionGesture, ActionSlot } from "@/store/tgiKeyTypes";
import { pushSettings } from "@/components/apps/settings/useSyncSettings";
import { ACTION_META, CONTROL_META } from "@/lib/tgiKeyMeta";
import { clearAction, flashAction, holdAction } from "@/lib/pulseAction";
import { flashSilent } from "@/lib/pulseSilent";
import { toggleFlashlight } from "@/lib/flashlight";
import { queueCameraLaunch } from "@/lib/cameraLaunch";
import { startVoiceRecording, stopVoiceRecording } from "@/lib/voiceRecorder";
import { startShare, stopShare } from "@/lib/screenShare";

/* TGI Key: one action per gesture. Held for HOLD_MS runs the hold action; a release before that is a tap, and a
   second tap within DOUBLE_MS makes it a double press. With no double action a tap runs at once. */

export const HOLD_MS = 550;
const DOUBLE_MS = 300;

let holdTimer: number | null = null;
let tapTimer: number | null = null;
let holdFired = false;
let pressing = false;
/** A first tap is waiting to see whether a second one follows. */
let tapPending = false;

const slotOf = (gesture: ActionGesture): ActionSlot => store.getState().settings.tgiKey[gesture];
const has = (gesture: ActionGesture) => slotOf(gesture).action !== "none";

function t(key: string) {
  return store.getState().lang.dict[key] ?? key;
}

const onOff = (on: boolean) => t(on ? "UI_ACTION_ON" : "UI_ACTION_OFF");

function phoneReady() {
  const s = store.getState();
  return !s.setup.active && !s.phone.deviceLockedBy && s.phone.accountEmail !== null;
}

/** Apps need an unlocked phone: ask for TGI Face / passcode and say so. */
function needsUnlock(): boolean {
  if (store.getState().phone.lockState === "unlocked") return false;
  store.dispatch(requestUnlock());
  return true;
}

async function runControl(control: ActionControl) {
  const { icon, color } = CONTROL_META[control];
  const s = store.getState();
  if (control === "showNearby") {
    if (!s.phone.showPhoneNearby.active) return flashAction(icon, color, t("UI_ACTION_UNAVAILABLE"));
    if (s.screenShare.sharing) stopShare();
    else await startShare();
    return flashAction(icon, color, onOff(store.getState().screenShare.sharing));
  }
  const on =
    control === "flight" ? !s.settings.flightMode : control === "tDrop" ? !s.settings.tDropEnabled : s.settings.theme !== "dark";
  if (control === "flight") store.dispatch(setFlightMode(on));
  else if (control === "tDrop") store.dispatch(setTDropEnabled(on));
  else store.dispatch(setTheme(on ? "dark" : "light"));
  pushSettings();
  flashAction(icon, color, onOff(on));
}

async function runAction(config: ActionSlot) {
  const s = store.getState();
  const { icon, color } = ACTION_META[config.action];
  switch (config.action) {
    case "silent": {
      const silent = !s.settings.doNotDisturb;
      store.dispatch(setDoNotDisturb(silent));
      pushSettings();
      clearAction();
      return flashSilent(silent);
    }
    case "flashlight":
      return flashAction(icon, color, onOff(await toggleFlashlight()));
    case "voiceMemo":
      if (s.voice.recordingSince !== null) {
        await stopVoiceRecording(false);
        return flashAction(icon, color, t("UI_ACTION_SAVED"));
      }
      if (await startVoiceRecording()) return clearAction();
      return flashAction(icon, color, t("UI_ACTION_FAILED"));
    case "controls":
      return runControl(config.control);
    case "camera":
      if (needsUnlock()) return flashAction(icon, color, t("UI_ACTION_UNLOCK"));
      queueCameraLaunch(config.camera);
      store.dispatch(openApp("camera"));
      return clearAction();
    case "openApp":
      if (!config.app) return flashAction(icon, color, t("UI_ACTION_PICK_APP"));
      if (needsUnlock()) return flashAction(icon, color, t("UI_ACTION_UNLOCK"));
      store.dispatch(openApp(config.app));
      return clearAction();
    case "none":
      return clearAction();
  }
}

function single() {
  if (has("press")) return void runAction(slotOf("press"));
  if (has("hold")) {
    const { icon, color } = ACTION_META[slotOf("hold").action];
    return flashAction(icon, color, t("UI_ACTION_HOLD"));
  }
  clearAction();
}

export function tgiKeyDown() {
  if (!phoneReady()) return;
  pressing = true;
  holdFired = false;
  if (tapTimer !== null) {
    window.clearTimeout(tapTimer);
    tapTimer = null;
  }
  if (!has("hold")) return;
  const { icon, color } = ACTION_META[slotOf("hold").action];
  holdAction(icon, color);
  holdTimer = window.setTimeout(() => {
    holdTimer = null;
    holdFired = true;
    tapPending = false;
    void runAction(slotOf("hold"));
  }, HOLD_MS);
}

export function tgiKeyUp() {
  if (!pressing) return;
  pressing = false;
  if (holdTimer !== null) {
    window.clearTimeout(holdTimer);
    holdTimer = null;
  }
  if (holdFired) return;
  if (tapPending) {
    tapPending = false;
    return void runAction(slotOf("double"));
  }
  if (!has("double")) return single();
  // Wait for a possible second tap; the first one alone runs the single press afterwards
  tapPending = true;
  clearAction();
  tapTimer = window.setTimeout(() => {
    tapTimer = null;
    tapPending = false;
    single();
  }, DOUBLE_MS);
}
