import { useEffect, useEffectEvent, useRef } from "react";
import { useAppDispatch } from "@/app/hooks";
import { fetchNui } from "@/lib/nui";
import { hideBanner, removeNotification, type PhoneNotification } from "@/store/notifSlice";

const AUTO_HIDE_MS = 5000;
const ACTION_HIDE_MS = 15000;

/** Banner lifecycle: auto-hide countdown (longer for actions banners), hover / drag pauses, close, swipe-away and answered close. */
export function useBannerClose(banner: PhoneNotification | null, allowed: boolean) {
  const dispatch = useAppDispatch();
  const expanded = banner !== null && allowed;
  const timerRef = useRef<number | null>(null);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const close = () => {
    clearTimer();
    dispatch(hideBanner());
  };

  const startTimer = (ms: number) => {
    clearTimer();
    timerRef.current = window.setTimeout(close, ms);
  };

  /** Swiped up: a plain notification is gone for good (list, badge and server, like Android); a request only folds away. */
  const dismiss = () => {
    if (!banner || banner.actions) return close();
    clearTimer();
    dispatch(removeNotification(banner.id));
    fetchNui("notificationDismissed", { app: banner.app, ids: [banner.id] }).catch(() => {});
  };

  /** Close after an accept/decline answer: the notification leaves the list too. */
  const closeAnswered = (id: number) => {
    clearTimer();
    dispatch(removeNotification(id));
  };

  // Plain banners that arrive while they can't show die at once; actions banners wait for unlock
  useEffect(() => {
    if (banner && !allowed && !banner.actions) dispatch(hideBanner());
  }, [banner, allowed, dispatch]);

  const syncAutoHide = useEffectEvent((shown: boolean, ms: number) => {
    if (shown) startTimer(ms);
    else clearTimer();
  });
  const stopAutoHide = useEffectEvent(clearTimer);

  useEffect(() => {
    syncAutoHide(expanded, banner?.actions ? ACTION_HIDE_MS : AUTO_HIDE_MS);
    if (expanded) return () => stopAutoHide();
  }, [banner, expanded]);

  return { expanded, clearTimer, startTimer, close, dismiss, closeAnswered };
}
