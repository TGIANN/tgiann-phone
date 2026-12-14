import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import {
  faBan,
  faBellSlash,
  faCamera,
  faCircleHalfStroke,
  faLayerGroup,
  faLightbulb,
  faMicrophone,
  faMobileScreen,
  faPlane,
  faSatelliteDish,
  faSliders,
} from "@fortawesome/free-solid-svg-icons";
import type { TgiKeyAction, ActionCameraMode, ActionControl, ActionGesture } from "@/store/tgiKeyTypes";

export interface ActionMeta {
  icon: IconDefinition;
  color: string;
  labelKey: string;
  descKey: string;
}

export const ACTION_META: Record<TgiKeyAction, ActionMeta> = {
  silent: { icon: faBellSlash, color: "#ff453a", labelKey: "UI_ACTION_SILENT", descKey: "UI_ACTION_SILENT_DESC" },
  camera: { icon: faCamera, color: "#30d158", labelKey: "UI_ACTION_CAMERA", descKey: "UI_ACTION_CAMERA_DESC" },
  flashlight: { icon: faLightbulb, color: "#ff9f0a", labelKey: "UI_ACTION_FLASHLIGHT", descKey: "UI_ACTION_FLASHLIGHT_DESC" },
  voiceMemo: { icon: faMicrophone, color: "#ff375f", labelKey: "UI_ACTION_VOICE", descKey: "UI_ACTION_VOICE_DESC" },
  controls: { icon: faSliders, color: "#0a84ff", labelKey: "UI_ACTION_CONTROLS", descKey: "UI_ACTION_CONTROLS_DESC" },
  openApp: { icon: faLayerGroup, color: "#5e5ce6", labelKey: "UI_ACTION_OPEN_APP", descKey: "UI_ACTION_OPEN_APP_DESC" },
  none: { icon: faBan, color: "#8e8e93", labelKey: "UI_ACTION_NONE", descKey: "UI_ACTION_NONE_DESC" },
};

export const CONTROL_META: Record<ActionControl, { icon: IconDefinition; color: string; labelKey: string }> = {
  flight: { icon: faPlane, color: "#ff9500", labelKey: "UI_SET_FLIGHT" },
  tDrop: { icon: faSatelliteDish, color: "#32ade6", labelKey: "UI_SET_TDROP" },
  darkMode: { icon: faCircleHalfStroke, color: "#636366", labelKey: "UI_SET_DARK_MODE" },
  showNearby: { icon: faMobileScreen, color: "#34c759", labelKey: "UI_SHOW_PHONE_NEARBY" },
};

export const CAMERA_MODE_KEYS: Record<ActionCameraMode, string> = {
  photo: "UI_CAM_PHOTO",
  selfie: "UI_ACTION_CAM_SELFIE",
  video: "UI_CAM_VIDEO",
  square: "UI_CAM_SQUARE",
};

export const GESTURE_KEYS: Record<ActionGesture, string> = {
  press: "UI_ACTION_GESTURE_PRESS",
  double: "UI_ACTION_GESTURE_DOUBLE",
  hold: "UI_ACTION_GESTURE_HOLD",
};
