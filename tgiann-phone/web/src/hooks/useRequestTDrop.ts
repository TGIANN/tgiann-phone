import { useStore } from "react-redux";
import type { RootState } from "@/app/store";
import { useAppDispatch } from "@/app/hooks";
import { openTDrop, setTDropPrompt, type TDropPayload } from "@/store/tdropSlice";
import { cancelOpenTDrops } from "@/components/tdrop/useTDropSends";

/**
 * The single entry point for starting an TDrop. Opens the share sheet
 * directly when TDrop is on; otherwise raises the global "turn it on?"
 * dialog (TDropPrompt) holding the payload. Every share button goes
 * through this, never dispatch openTDrop directly from a component.
 * Requests still open in a previous sheet are cancelled first.
 */
export function useRequestTDrop() {
  const dispatch = useAppDispatch();
  const store = useStore<RootState>();

  return (payload: TDropPayload) => {
    if (store.getState().settings.tDropEnabled) {
      cancelOpenTDrops(store.getState(), dispatch);
      dispatch(openTDrop(payload));
    } else {
      dispatch(setTDropPrompt(payload));
    }
  };
}
