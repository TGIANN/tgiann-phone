import { useCallback, useEffect } from "react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { addNotification } from "@/store/notifSlice";
import { setSocialData } from "@/store/socialSlice";
import { useLang } from "@/hooks/useLang";
import { kiwitterApi } from "@/components/apps/kiwitter/kiwitterApi";
import type { SocialDataResponse, SocialToastInput } from "@/types/social";
import { KIWITTER_APP } from "@/components/apps/kiwitter/kiwitterAdapter";
import { kiwitterNav } from "@/components/apps/kiwitter/kiwitterNav";

/** Kiwitter slice of the shared social store (undefined before the first snapshot). */
export function useKiwitterState() {
  return useAppSelector((s) => s.social.apps[KIWITTER_APP]);
}

/** Store action for a `kiwitterData` / `kiwitterLogin` / `kiwitterSwitchAccount` / `socialSignupVerify` answer. */
export const kiwitterSnapshot = (res: SocialDataResponse) =>
  setSocialData({
    app: KIWITTER_APP,
    profile: res.profile ?? null,
    limits: res.limits ?? null,
    feed: res.feed,
    unread: res.unread ?? 0,
    plans: res.plans ?? null,
    features: res.features ?? null,
    banned: res.banned ?? null,
    signedOut: res.signedOut === true || !res.profile,
    accounts: Array.isArray(res.accounts) ? res.accounts : [],
    canCreate: res.canCreate === true,
    profileLimit: res.profileLimit,
    owned: res.owned === true,
    online: res.online,
  });

/** Snapshot once per session (and again after `invalidateSocial("kiwitter")`); deltas keep it fresh afterwards. */
export function useKiwitterLoad() {
  const dispatch = useAppDispatch();
  const loaded = useAppSelector(
    (s) => s.social.apps[KIWITTER_APP]?.loaded === true,
  );
  useEffect(() => {
    if (loaded) return;
    kiwitterApi
      .data()
      .then((res) => {
        if (!res?.ok) return;
        kiwitterNav.reset();
        dispatch(kiwitterSnapshot(res));
      })
      .catch(() => {});
  }, [loaded, dispatch]);
  return loaded;
}

/** Server answers carry lang keys: shown as a Kiwitter notification on the pulse. Returns `ok`. */
export function useKiwitterToast() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  return useCallback(
    (result: SocialToastInput, fallback?: string) => {
      const key =
        result?.message ??
        result?.error ??
        (result?.ok ? fallback : "UI_SOCIAL_MSG_FAILED");
      if (key)
        dispatch(
          addNotification({
            app: KIWITTER_APP,
            title: lang("UI_KIWITTER_TITLE"),
            message: lang(key),
          }),
        );
      return result?.ok === true;
    },
    [dispatch, lang],
  );
}
