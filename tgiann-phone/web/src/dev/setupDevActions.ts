import store, { type AppDispatch } from "@/app/store";
import { applyPhoneState } from "@/lib/phoneState";
import { setPhoneMeta } from "@/store/phoneSlice";
import { mockResumeState, setupScenario } from "@/dev/mockSetup";

interface DevAction {
  label: string;
  run: (dispatch: AppDispatch) => void;
}

function start(dispatch: AppDispatch, simEnabled: boolean, hasSim: boolean) {
  setupScenario.simEnabled = simEnabled;
  setupScenario.hasSim = hasSim;
  dispatch(setPhoneMeta({ simEnabled }));
  applyPhoneState(dispatch, store.getState(), { status: "setup" });
}

export const SETUP_DEV_ACTIONS: DevAction[] = [
  { label: "Setup: SIM on", run: (dispatch) => start(dispatch, true, false) },
  { label: "Setup: SIM off", run: (dispatch) => start(dispatch, false, false) },
  { label: "Setup: has SIM", run: (dispatch) => start(dispatch, true, true) },
  {
    label: "Setup: resume",
    run: (dispatch) => {
      dispatch(setPhoneMeta({ simEnabled: setupScenario.simEnabled }));
      applyPhoneState(dispatch, store.getState(), mockResumeState());
    },
  },
  {
    label: "Setup: fail next finish",
    run: () => {
      setupScenario.failNextComplete = true;
    },
  },
];
