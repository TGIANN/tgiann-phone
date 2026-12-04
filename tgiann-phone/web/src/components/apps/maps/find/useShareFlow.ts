import { useState } from "react";
import type { ShareRequest } from "@/types/maps";
import { mapsShareRequest, mapsShareRespond, mapsShareStart, mapsShareStop, type MapsResult, type ShareDuration } from "@/components/apps/maps/mapsApi";
import type { DurationTarget } from "@/components/apps/maps/find/ShareDurationSheet";

export type PickerMode = "share" | "request" | null;

/** Share / request / answer / stop flows of the Find tab with their sheets' state and one error slot. */
export function useShareFlow(reload: () => void) {
  const [picker, setPicker] = useState<PickerMode>(null);
  const [target, setTarget] = useState<DurationTarget | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const run = async (task: () => Promise<MapsResult | undefined>, onOk?: () => void) => {
    if (busy) return false;
    setBusy(true);
    const res = await task().catch(() => undefined);
    setBusy(false);
    if (!res?.ok) {
      setError(res?.error ?? "UI_MAPS_ERR_FAILED");
      return false;
    }
    onOk?.();
    reload();
    return true;
  };

  /** A number came out of the contact picker. */
  const picked = (number: string, serverName?: string) => {
    const mode = picker;
    setPicker(null);
    if (mode === "share") setTarget({ number, serverName });
    else if (mode === "request") void run(() => mapsShareRequest(number), () => setNotice("UI_MAPS_REQUEST_SENT"));
  };

  const confirmDuration = (duration: ShareDuration) => {
    const current = target;
    if (!current) return;
    const task = current.requestId !== undefined ? () => mapsShareRespond(current.requestId as number, true, duration) : () => mapsShareStart(current.number, duration);
    void run(task, () => setTarget(null));
  };

  return {
    picker,
    target,
    busy,
    error,
    notice,
    openPicker: (mode: Exclude<PickerMode, null>) => setPicker(mode),
    closePicker: () => setPicker(null),
    picked,
    shareWith: (number: string, serverName?: string, serverAvatar?: string) => setTarget({ number, serverName, serverAvatar }),
    closeTarget: () => setTarget(null),
    confirmDuration,
    accept: (request: ShareRequest) => setTarget({ number: request.number, serverName: request.name, serverAvatar: request.avatarUrl, requestId: request.id }),
    decline: (request: ShareRequest) => void run(() => mapsShareRespond(request.id, false)),
    request: (number: string) => void run(() => mapsShareRequest(number), () => setNotice("UI_MAPS_REQUEST_SENT")),
    stop: (shareId: number) => run(() => mapsShareStop(shareId)),
    stopAll: async (ids: number[]) => {
      setBusy(true);
      const results = await Promise.all(ids.map((id) => mapsShareStop(id).catch(() => undefined)));
      setBusy(false);
      if (results.some((r) => !r?.ok)) setError("UI_MAPS_ERR_FAILED");
      reload();
    },
    fail: (key: string) => setError(key),
    clearError: () => setError(null),
    clearNotice: () => setNotice(null),
  };
}

export type ShareFlow = ReturnType<typeof useShareFlow>;
