import { useSyncExternalStore } from "react";
import { fetchNui } from "@/lib/nui";

/* Selfie poses of the front lens (tgiann-phone client/animations.lua): the free hand and the face to the lens, on the
   phone in hand and on the selfie stick. "" = the panel's own selfie pose. One state for the Camera app and video calls. */

interface PoseState {
  enabled: boolean;
  pose: string;
  poses: string[];
}

let state: PoseState = { enabled: false, pose: "", poses: [] };
const subscribers = new Set<() => void>();

function update(next: Partial<PoseState>) {
  state = { ...state, ...next };
  subscribers.forEach((fn) => fn());
}

window.addEventListener(
  "message",
  (
    event: MessageEvent<{ action?: string; data?: Partial<PoseState> | null }>,
  ) => {
    if (event.data?.action !== "cameraPose") return;
    const data = event.data.data ?? {};
    update({
      enabled: data.enabled === true,
      pose: typeof data.pose === "string" ? data.pose : "",
      poses: Array.isArray(data.poses)
        ? data.poses.filter((p): p is string => typeof p === "string")
        : state.poses,
    });
  },
);

// only the latest pick's answer counts: an older one landing after a newer pick would undo it
let pickSeq = 0;

export async function pickPose(pose: string) {
  if (pose === state.pose) return;
  const seq = ++pickSeq;
  const previous = state.pose;
  update({ pose });
  const res = await fetchNui<{ pose?: string } | null>(
    "cameraPose",
    { pose },
    { mockData: { pose } },
  ).catch(() => null);
  if (seq !== pickSeq) return;
  // the client answers with what it stored; no answer = nothing stored
  update({ pose: res ? (typeof res.pose === "string" ? res.pose : "") : previous });
}

/** Language key of a pose chip ("" = the default pose). */
export function poseLabel(pose: string) {
  return pose ? `UI_CAMERA_POSE_${pose.toUpperCase()}` : "UI_CAMERA_POSE_NONE";
}

export function usePose() {
  return useSyncExternalStore(
    (fn) => {
      subscribers.add(fn);
      return () => {
        subscribers.delete(fn);
      };
    },
    () => state,
  );
}
