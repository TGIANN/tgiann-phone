import { useEffect, useState } from "react";
import { useStore } from "react-redux";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { pinSuccess, setFaceUnlockReady } from "@/store/phoneSlice";
import type { RootState } from "@/app/store";

export type FacePhase = "lock" | "scan" | "match" | "ok" | "fail";

const LOCK_VISIBLE_MS = 300;
const SCAN_MS = 650;
/** The check drawn in the square before it folds back to the open lock. */
const MATCH_MS = 280;
const OK_MS = 200;
const FAIL_VISIBLE_MS = 650;

/** Lock screen TGI Face in the pulse: closed lock, then with registered faces a scan that either arms the next
 *  swipe up (open lock until the phone unlocks) or fails back to the lock. A scan finishing on the passcode pad
 *  unlocks at once. Null while the phone is not on the lock screen or passcode pad. */
export function useTgiFacePhase(): FacePhase | null {
  const dispatch = useAppDispatch();
  const store = useStore<RootState>();
  const open = useAppSelector((s) => s.phone.open);
  const lockState = useAppSelector((s) => s.phone.lockState);
  const pin = useAppSelector((s) => s.phone.pin);
  const tgiFaceMatch = useAppSelector((s) => s.phone.tgiFaceMatch);
  const ready = useAppSelector((s) => s.phone.faceUnlockReady);
  const registered = useAppSelector((s) => s.settings.tgiFaces.length > 0);
  const [phase, setPhase] = useState<FacePhase>("lock");
  const onLockFlow = open && (lockState === "locked" || lockState === "pin");
  // The passcode pad keeps a running scan going
  const active = onLockFlow && registered && pin !== null && !ready;

  useEffect(() => {
    if (!active) {
      if (ready) return;
      const reset = setTimeout(() => setPhase("lock"), 0);
      return () => clearTimeout(reset);
    }
    const timers = [
      setTimeout(() => setPhase("scan"), LOCK_VISIBLE_MS),
      setTimeout(() => setPhase(tgiFaceMatch ? "match" : "fail"), LOCK_VISIBLE_MS + SCAN_MS),
      ...(tgiFaceMatch ? [setTimeout(() => setPhase("ok"), LOCK_VISIBLE_MS + SCAN_MS + MATCH_MS)] : []),
      tgiFaceMatch
        ? setTimeout(() => {
            if (store.getState().phone.lockState === "pin") dispatch(pinSuccess());
            else dispatch(setFaceUnlockReady(true));
          }, LOCK_VISIBLE_MS + SCAN_MS + MATCH_MS + OK_MS)
        : setTimeout(() => setPhase("lock"), LOCK_VISIBLE_MS + SCAN_MS + FAIL_VISIBLE_MS),
    ];
    return () => timers.forEach(clearTimeout);
  }, [active, ready, tgiFaceMatch, dispatch, store]);

  return onLockFlow ? phase : null;
}
