import type { ActionCameraMode } from "@/store/tgiKeyTypes";

/* Mode the next camera launch starts in (TGI Key), taken once by the camera when it mounts. */

let pending: ActionCameraMode | null = null;

export function queueCameraLaunch(mode: ActionCameraMode) {
  pending = mode;
}

export function takeCameraLaunch(): ActionCameraMode | null {
  const mode = pending;
  pending = null;
  return mode;
}
