import store from "@/app/store";
import { openApp } from "@/store/phoneSlice";

/** What a capture request accepts; `startVideo` opens the camera on the video mode. */
export interface CaptureKinds {
  photo: boolean;
  video: boolean;
  startVideo?: boolean;
}

interface PendingCapture {
  onCaptured: (url: string) => void;
  kinds: CaptureKinds;
  /** Screen to return to once the shot is taken. */
  returnApp: string;
}

let pending: PendingCapture | null = null;
/** A shot was taken and is uploading — leaving the camera must not drop the request. */
let inFlight = false;

/** Opens the camera for one shot (a photo unless `kinds` allows video); the url comes back to the caller and
 *  the phone returns to `returnApp`. Leaving the camera without shooting cancels. */
export function openCameraForCapture(
  returnApp: string,
  onCaptured: (url: string) => void,
  kinds: CaptureKinds = { photo: true, video: false },
) {
  pending = {
    onCaptured,
    returnApp,
    kinds: kinds.photo || kinds.video ? kinds : { ...kinds, photo: true },
  };
  inFlight = false;
  store.dispatch(openApp("camera"));
}

/** Camera app → a photo was saved. True when a capture request consumed it. */
export function finishCapture(url: string): boolean {
  const request = pending;
  pending = null;
  inFlight = false;
  if (!request) return false;
  // The upload may outlive the camera screen; do not yank the player out of wherever they went
  if (store.getState().phone.activeApp === "camera")
    store.dispatch(openApp(request.returnApp));
  request.onCaptured(url);
  return true;
}

/** Kinds the open capture request accepts; null = the camera is used on its own. */
export function captureKinds(): CaptureKinds | null {
  return pending?.kinds ?? null;
}

/** Camera app → the shutter fired; the upload now owns the request. */
export function beginCaptureUpload() {
  inFlight = pending !== null;
}

/** Camera screen left without a shot in flight (or the upload failed). */
export function cancelCapture(force = false) {
  if (inFlight && !force) return;
  pending = null;
  inFlight = false;
}
