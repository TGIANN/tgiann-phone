import { useCallback, useState } from "react";
import { useAppDispatch } from "@/app/hooks";
import {
  invalidateSocial,
  setProfile,
  setSocialAccounts,
} from "@/store/socialSlice";
import { kiwitterApi } from "@/components/apps/kiwitter/kiwitterApi";
import { KIWITTER_APP } from "@/components/apps/kiwitter/kiwitterAdapter";
import { kiwitterNav } from "@/components/apps/kiwitter/kiwitterNav";
import { kiwitterSignin } from "@/components/apps/kiwitter/kiwitterSignin";
import {
  kiwitterSnapshot,
  useKiwitterToast,
} from "@/components/apps/kiwitter/useKiwitterLoad";
import type { SocialDataResponse } from "@/types/social";

/** Sign out, log in with a password, switch between remembered accounts, set the password, delete. */
export function useKiwitterAccount() {
  const dispatch = useAppDispatch();
  const toast = useKiwitterToast();
  const [busy, setBusy] = useState(false);

  const run = useCallback(
    async <T>(call: () => Promise<T>): Promise<T | undefined> => {
      setBusy(true);
      try {
        return await call();
      } catch {
        return undefined;
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  /** A snapshot answer replaces the app state; the tabs start fresh. */
  const enter = useCallback(
    (res: SocialDataResponse) => {
      kiwitterSignin.show("home", "");
      kiwitterNav.reset();
      dispatch(kiwitterSnapshot(res));
    },
    [dispatch],
  );

  const signOut = useCallback(async () => {
    const res = await run(kiwitterApi.signOut);
    if (!toast(res ?? { ok: false }, "UI_SOCIAL_MSG_SIGNED_OUT")) return;
    dispatch(invalidateSocial(KIWITTER_APP));
  }, [run, toast, dispatch]);

  /** Resolves the error lang key (shown inline by the form), or null on success. */
  const login = useCallback(
    async (login: string, password: string): Promise<string | null> => {
      const res = await run(() => kiwitterApi.login(login, password));
      if (!res?.ok) return res?.error ?? "UI_SOCIAL_MSG_FAILED";
      enter(res);
      return null;
    },
    [run, enter],
  );

  const switchTo = useCallback(
    async (id: number) => {
      const res = await run(() => kiwitterApi.switchAccount(id));
      if (res?.ok) return enter(res);
      if (res?.accounts)
        dispatch(
          setSocialAccounts({ app: KIWITTER_APP, accounts: res.accounts }),
        );
      toast(res ?? { ok: false });
    },
    [run, enter, toast, dispatch],
  );

  const forget = useCallback(
    async (id: number) => {
      const res = await run(() => kiwitterApi.forgetAccount(id));
      if (!toast(res ?? { ok: false }, "")) return;
      if (res?.accounts)
        dispatch(
          setSocialAccounts({ app: KIWITTER_APP, accounts: res.accounts }),
        );
    },
    [run, toast, dispatch],
  );

  /** Resolves the error lang key (shown inline by the sheet), or null on success. */
  const setPassword = useCallback(
    async (password: string, current?: string): Promise<string | null> => {
      const res = await run(() => kiwitterApi.setPassword(password, current));
      if (!res?.ok) return res?.error ?? "UI_SOCIAL_MSG_FAILED";
      if (res.profile)
        dispatch(
          setProfile({ app: KIWITTER_APP, profile: res.profile, own: true }),
        );
      toast(res);
      return null;
    },
    [run, toast, dispatch],
  );

  const deleteAccount = useCallback(
    async (handle: string) => {
      const res = await run(() => kiwitterApi.deleteAccount(handle));
      if (!toast(res ?? { ok: false })) return false;
      dispatch(invalidateSocial(KIWITTER_APP));
      return true;
    },
    [run, toast, dispatch],
  );

  return { busy, signOut, login, switchTo, forget, setPassword, deleteAccount };
}
