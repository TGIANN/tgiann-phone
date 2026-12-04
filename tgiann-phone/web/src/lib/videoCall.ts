import { isEnvBrowser } from "fivem-nui-react";
import { fetchNui } from "@/lib/nui";
import store from "@/app/store";
import { setVideoOn } from "@/store/activeCallSlice";
import { addNotification } from "@/store/notifSlice";
import { videoStreams } from "@/lib/videoStreams";
import { effectsActive, renderEffects, resetEffects } from "@/lib/faceEffects";
import { createVideoMesh, type VideoSignal, type VideoSignalType } from "@lib-shared/video/mesh";
import type { CallActionResult, PhoneCallView } from "@/types/phone";
import { MOCK_VIDEO_ICE } from "@/dev/mockNui";

/* The phone call's video: the shared mesh (tgiann-phone-lib) with this
   phone's call state, camera and face effects. Participants are numbers. */

interface IceResult {
  ok: boolean;
  error?: string;
  iceServers?: RTCIceServer[];
}

/** The scripted phone camera is up (lib camera); always released with the stream. */
let cameraOpen = false;

function notify(key: string) {
  const dict = store.getState().lang.dict;
  store.dispatch(addNotification({ app: "phone", title: dict.UI_CALL ?? "Call", message: dict[key] ?? key }));
}

const mesh = createVideoMesh({
  streams: videoStreams,
  me: () => store.getState().activeCall.call?.me ?? "",
  quality: () => store.getState().phone.videoCalls.quality,
  localOn: () => store.getState().activeCall.videoOn,
  live: () => store.getState().activeCall.call?.status === "active",
  send: (to: string, type: VideoSignalType, payload: unknown) => {
    fetchNui("videoSignal", { to, type, payload }).catch(() => {});
  },
  iceServers: async () => {
    const res = await fetchNui<IceResult>("videoIceServers", {}, { mockData: MOCK_VIDEO_ICE, mockDelay: 100 });
    if (!res?.ok) {
      notify(res?.error ?? "UI_CALL_ERR_VIDEO_OFF");
      return null;
    }
    return res.iceServers ?? [];
  },
  devPattern: isEnvBrowser(),
  effects: { active: effectsActive, render: renderEffects, reset: resetEffects },
  log: (msg) => {
    fetchNui("camLog", { msg }).catch(() => {});
  },
});

function releaseCamera() {
  if (!cameraOpen) return;
  cameraOpen = false;
  fetchNui("videoCamera", { open: false }).catch(() => {});
}

/** Signaling from another participant (App.tsx "videoSignal"). */
export function onVideoSignal(signal: VideoSignal) {
  return mesh.onSignal(signal);
}

/** Camera on: capture the game view, tell the call, put the track on every open connection. */
export async function startVideo(): Promise<boolean> {
  const call = store.getState().activeCall.call;
  if (!call || call.status !== "active" || store.getState().activeCall.videoOn) return false;
  if (!(await mesh.ensureIce())) return false;
  const res = await fetchNui<CallActionResult>("callVideo", { on: true }, { mockData: { ok: true }, mockDelay: 100 });
  if (!res?.ok) {
    notify(res?.error ?? "UI_CALL_ERR_VIDEO_OFF");
    return false;
  }
  cameraOpen = true;
  fetchNui("videoCamera", { open: true }).catch(() => {});
  if (!mesh.openLocal()) {
    notify("UI_CALL_ERR_VIDEO_OFF");
    fetchNui("callVideo", { on: false }).catch(() => {});
    releaseCamera();
    return false;
  }
  store.dispatch(setVideoOn(true));
  mesh.attachAll(true);
  syncPeers(store.getState().activeCall.call);
  return true;
}

/** Camera off: our track leaves every connection, the others keep streaming to us. */
export function stopVideo(tellServer = true) {
  const wasOn = store.getState().activeCall.videoOn;
  mesh.attachAll(false);
  mesh.closeLocal();
  releaseCamera();
  if (wasOn) {
    store.dispatch(setVideoOn(false));
    if (tellServer) fetchNui("callVideo", { on: false }).catch(() => {});
  }
  syncPeers(store.getState().activeCall.call);
}

/** Call state changed: a connection per participant while either side streams; gone ones close. */
export function syncPeers(call: PhoneCallView | null) {
  if (!call || call.status !== "active") {
    if (mesh.busy() || cameraOpen) {
      mesh.teardown();
      releaseCamera();
      if (store.getState().activeCall.videoOn) store.dispatch(setVideoOn(false));
    }
    return;
  }
  mesh.sync(
    (call.participants ?? [])
      .filter((p) => p.number !== call.me && p.state === "joined")
      .map((p) => ({ id: p.number, video: p.video })),
  );
}

/** Flip between the selfie and the back camera. */
export function flipVideoCamera() {
  fetchNui("cameraFlip").catch(() => {});
}

/** Zoom steps of the camera menu (1x = the phone camera's default field of view). */
export const VIDEO_ZOOMS = [0.5, 1, 2, 3];
const ZOOM_FOV: Record<number, number> = { 0.5: 70, 1: 55, 2: 38, 3: 25 };

export function setVideoZoom(level: number) {
  fetchNui("cameraZoom", { fov: ZOOM_FOV[level] ?? 55 }).catch(() => {});
}
