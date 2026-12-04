import type { AppDispatch } from "@/app/store";
import { setDeviceLocked, setLockedHasSim } from "@/store/phoneSlice";
import { toggleMockEjectFailure } from "@/dev/mockDevice";

const MOCK_LOCKED_BY = "nova.reed@loco.mail";

const showLocked = (dispatch: AppDispatch, hasSim: boolean) => {
  dispatch(setLockedHasSim(hasSim));
  dispatch(setDeviceLocked(MOCK_LOCKED_BY));
};

/** Locked-device screen states; the mock password is 123456, "limit" answers the rate limit. */
export const DEVICE_LOCK_DEV_ACTIONS: { label: string; run: (dispatch: AppDispatch) => void }[] = [
  { label: "Locked: with SIM", run: (dispatch) => showLocked(dispatch, true) },
  { label: "Locked: no SIM", run: (dispatch) => showLocked(dispatch, false) },
  { label: "Locked: off", run: (dispatch) => dispatch(setDeviceLocked(null)) },
  { label: "Toggle eject SIM failure", run: () => toggleMockEjectFailure() },
];
