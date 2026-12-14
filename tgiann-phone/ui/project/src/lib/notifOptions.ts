import type { RootState } from "@/app/store";
import type { PhoneNotification } from "@/store/notifSlice";
import { DEFAULT_NOTIF_OPTIONS, type AppNotifOptions } from "@/store/settingsTypes";

export function notifOptionsOf(state: RootState, appId: string): AppNotifOptions {
  return state.settings.appNotifOptions[appId] ?? DEFAULT_NOTIF_OPTIONS;
}

/** The app's notifications are off, or this type of them is. Actions banners always come through (an answer waits). */
export function isNotifBlocked(state: RootState, notif: Pick<PhoneNotification, "app" | "category" | "actions">): boolean {
  if (state.settings.appNotifPrefs[notif.app] === false) return true;
  if (!notif.category || notif.actions) return false;
  return notifOptionsOf(state, notif.app).muted.includes(notif.category);
}
