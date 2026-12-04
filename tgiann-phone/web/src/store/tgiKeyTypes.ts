export type TgiKeyAction = "silent" | "camera" | "flashlight" | "voiceMemo" | "controls" | "openApp" | "none";

export type ActionCameraMode = "photo" | "selfie" | "video" | "square";

export type ActionControl = "flight" | "tDrop" | "darkMode" | "showNearby";

/** How the button is pressed: one tap, two quick taps, or held down. */
export type ActionGesture = "press" | "double" | "hold";

/** What one gesture does. */
export interface ActionSlot {
  action: TgiKeyAction;
  camera: ActionCameraMode;
  control: ActionControl;
  /** App opened by the openApp action. */
  app: string | null;
}

export type TgiKeyConfig = Record<ActionGesture, ActionSlot>;

export const ACTION_GESTURES: ActionGesture[] = ["press", "double", "hold"];
export const TGI_KEY_ACTIONS: TgiKeyAction[] = ["silent", "camera", "flashlight", "voiceMemo", "controls", "openApp", "none"];
export const ACTION_CAMERA_MODES: ActionCameraMode[] = ["photo", "selfie", "video", "square"];
export const ACTION_CONTROLS: ActionControl[] = ["flight", "tDrop", "darkMode", "showNearby"];

const slot = (action: TgiKeyAction): ActionSlot => ({ action, camera: "photo", control: "flight", app: null });

/** phone default: holding switches Silent mode, single and double press do nothing. */
export const DEFAULT_TGI_KEY: TgiKeyConfig = { press: slot("none"), double: slot("none"), hold: slot("silent") };

const pick = <T extends string>(list: T[], value: unknown, fallback: T): T =>
  list.includes(value as T) ? (value as T) : fallback;

export function sanitizeActionSlot(raw: unknown, fallback: ActionSlot): ActionSlot {
  const value = (raw && typeof raw === "object" ? raw : {}) as Partial<Record<keyof ActionSlot, unknown>>;
  return {
    action: pick(TGI_KEY_ACTIONS, value.action, fallback.action),
    camera: pick(ACTION_CAMERA_MODES, value.camera, fallback.camera),
    control: pick(ACTION_CONTROLS, value.control, fallback.control),
    app: typeof value.app === "string" && value.app.length <= 40 ? value.app : null,
  };
}

export function sanitizeTgiKey(raw: unknown): TgiKeyConfig {
  const value = (raw && typeof raw === "object" ? raw : {}) as Partial<Record<ActionGesture, unknown>>;
  return {
    press: sanitizeActionSlot(value.press, DEFAULT_TGI_KEY.press),
    double: sanitizeActionSlot(value.double, DEFAULT_TGI_KEY.double),
    hold: sanitizeActionSlot(value.hold, DEFAULT_TGI_KEY.hold),
  };
}
