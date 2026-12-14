import type { AppDispatch, RootState } from "@/app/store";
import { foldBlocked, selectUnfolded } from "@/store/foldSelectors";
import { startFold, toggleUnfolded } from "@/store/phoneSlice";

/** The fold key or tile: plays the hinge when the shape really changes, otherwise only stores the choice. */
export const foldPhone = () => (dispatch: AppDispatch, getState: () => RootState) => {
  const s = getState();
  if (s.phone.lockState !== "unlocked" || s.phone.foldClosing !== null) return;
  if (!s.phone.open || s.settings.motionLevel === "off" || foldBlocked(s)) {
    dispatch(toggleUnfolded());
    return;
  }
  dispatch(startFold(selectUnfolded(s)));
};
