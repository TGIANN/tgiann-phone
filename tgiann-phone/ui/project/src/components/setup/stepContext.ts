import { createContext, useContext } from "react";
import { useAppDispatch } from "@/app/hooks";
import type { SetupStepId } from "@/store/setupSlice";
import { goNext } from "@/components/setup/setupNav";

/** The step a page belongs to; an exiting page keeps its own id while the store moves on. */
export const SetupStepContext = createContext<SetupStepId>("hello");

export const usePageStep = () => useContext(SetupStepContext);

/** `next()` pushes the step after this page's own step. */
export function usePageNav() {
  const dispatch = useAppDispatch();
  const step = usePageStep();
  return { step, next: () => dispatch(goNext(step)) };
}
