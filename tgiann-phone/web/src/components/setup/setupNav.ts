import type { AppDispatch, RootState } from "@/app/store";
import { finishSetup, goToStep, type SetupState, type SetupStepId } from "@/store/setupSlice";
import { pinSuccess } from "@/store/phoneSlice";

type FlowInput = Pick<SetupState, "account" | "resumed" | "pin">;

/** Steps the wizard shows for this state, in order. */
export function setupSteps({ account, resumed, pin }: FlowInput): SetupStepId[] {
  if (account === "restored") return ["hello", "appearance", "account", "finish"];
  const head: SetupStepId[] = resumed ? [] : ["hello", "appearance", "account"];
  const tgiFace: SetupStepId[] = pin !== null ? ["tgiface"] : [];
  return [...head, "number", "passcode", ...tgiFace, "tgiAvatar", "pet", "wallpaper", "preferences", "finish"];
}

export function stepAfter(flow: FlowInput, step: SetupStepId): SetupStepId | null {
  const steps = setupSteps(flow);
  const i = steps.indexOf(step);
  return i >= 0 && i < steps.length - 1 ? steps[i + 1] : null;
}

/** Previous step, or null when there is none or it lies at or before an account that already exists. */
export function stepBefore(flow: FlowInput, step: SetupStepId): SetupStepId | null {
  const steps = setupSteps(flow);
  const i = steps.indexOf(step);
  if (i <= 0) return null;
  if (flow.account !== "none" && i - 1 <= steps.indexOf("account")) return null;
  return steps[i - 1];
}

/** Push the step after `from`; a page that is already leaving (double press) does nothing. */
export const goNext = (from: SetupStepId) => (dispatch: AppDispatch, getState: () => RootState) => {
  const setup = getState().setup;
  if (setup.step !== from) return;
  const next = stepAfter(setup, from);
  if (next) dispatch(goToStep({ step: next, direction: 1 }));
};

export const goBack = (from: SetupStepId) => (dispatch: AppDispatch, getState: () => RootState) => {
  const setup = getState().setup;
  if (setup.step !== from) return;
  const prev = stepBefore(setup, from);
  if (prev) dispatch(goToStep({ step: prev, direction: -1 }));
};

/** Leaves the wizard onto the unlocked home screen (its enter animation plays on mount). */
export const closeWizard = () => (dispatch: AppDispatch) => {
  dispatch(finishSetup());
  dispatch(pinSuccess());
};
