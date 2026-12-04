import { useEffect } from "react";
import { fetchNui } from "@/lib/nui";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import type { AppDispatch, RootState } from "@/app/store";
import { markNotificationsRead } from "@/store/notifSlice";

const readApp = (app: string) => (dispatch: AppDispatch, getState: () => RootState) => {
  const ids = getState()
    .notif.items.filter((n) => n.app === app && !n.actions)
    .map((n) => n.id);
  if (ids.length === 0) return;
  dispatch(markNotificationsRead(ids));
  fetchNui("notificationDismissed", { app, ids }).catch(() => {});
};

const frontApp = (s: RootState) => (s.phone.open && s.phone.lockState === "unlocked" ? s.phone.activeApp : null);

/** An app on screen reads its notifications: they leave the list and the badge, and the server forgets them.
 *  One arriving while its app is in front still shows its banner but never stacks up a badge. */
export function useReadOnAppOpen() {
  const dispatch = useAppDispatch();
  const app = useAppSelector(frontApp);
  const unread = useAppSelector((s) => {
    const front = frontApp(s);
    return front !== null && s.notif.items.some((n) => n.app === front && !n.actions);
  });

  useEffect(() => {
    if (app && unread) dispatch(readApp(app));
  }, [app, unread, dispatch]);
}
