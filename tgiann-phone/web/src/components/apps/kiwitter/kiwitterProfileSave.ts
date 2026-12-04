import store from "@/app/store";
import { addNotification } from "@/store/notifSlice";
import { applySocialDelta } from "@/store/socialSlice";
import {
  kiwitterApi,
  type KiwitterProfilePatch,
} from "@/components/apps/kiwitter/kiwitterApi";
import { KIWITTER_APP } from "@/components/apps/kiwitter/kiwitterAdapter";

function notify(key: string) {
  const dict = store.getState().lang.dict;
  store.dispatch(
    addNotification({
      app: KIWITTER_APP,
      title: dict.UI_KIWITTER_TITLE ?? "Kiwitter",
      message: dict[key] ?? key,
    }),
  );
}

/** Saves own profile fields. Store-bound (not a hook) so a camera capture can finish after the app unmounted. */
export async function saveKiwitterProfile(
  patch: KiwitterProfilePatch,
): Promise<boolean> {
  const res = await kiwitterApi.updateProfile(patch).catch(() => undefined);
  if (!res?.ok || !res.profile) {
    notify(res?.error ?? "UI_SOCIAL_MSG_FAILED");
    return false;
  }
  store.dispatch(
    applySocialDelta({
      app: KIWITTER_APP,
      delta: { type: "profile", profile: res.profile },
    }),
  );
  notify("UI_SOCIAL_MSG_SAVED");
  return true;
}
