import { useEffect, useRef } from "react";
import { useAppDispatch } from "@/app/hooks";
import { setAppSwitcher } from "@/store/phoneSlice";

const EMPTY_CLOSE_MS = 900;

/** Closes the app switcher shortly after its last card was swiped away (not when it opened empty). */
export function useSwitcherAutoClose(count: number) {
  const dispatch = useAppDispatch();
  const hadApps = useRef(count > 0);

  useEffect(() => {
    if (count > 0) {
      hadApps.current = true;
      return;
    }
    if (!hadApps.current) return;
    const id = setTimeout(() => dispatch(setAppSwitcher(false)), EMPTY_CLOSE_MS);
    return () => clearTimeout(id);
  }, [count, dispatch]);
}
