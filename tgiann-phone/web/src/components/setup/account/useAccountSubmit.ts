import { useState } from "react";
import { useStore } from "react-redux";
import { fetchNui } from "@/lib/nui";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import type { RootState } from "@/app/store";
import type { PhoneStatePayload } from "@/types/phone";
import { applyPhoneState } from "@/lib/phoneState";
import { setTheme } from "@/store/settingsSlice";
import { setSetupAccount } from "@/store/setupSlice";
import { goNext } from "@/components/setup/setupNav";
import { localValid, passwordValid } from "@/components/setup/account/accountRules";
import { mockSetupAccount } from "@/dev/mockSetup";

export interface SetupAccountResult {
  ok: boolean;
  error?: string;
  state?: PhoneStatePayload;
}

/** setupAccount call: applies the returned ready state and moves on (welcome back for a finished account). */
export function useAccountSubmit() {
  const dispatch = useAppDispatch();
  const store = useStore<RootState>();
  const mode = useAppSelector((s) => s.setup.accountMode);
  const local = useAppSelector((s) => s.setup.email);
  const password = useAppSelector((s) => s.setup.password);
  const confirm = useAppSelector((s) => s.setup.passwordConfirm);
  const domain = useAppSelector((s) => s.phone.emailDomain);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const valid = localValid(local) && passwordValid(password) && (mode !== "register" || confirm === password);

  const submit = async () => {
    if (!valid || busy) return;
    setBusy(true);
    setError(null);
    const pickedTheme = store.getState().settings.theme;
    const req = { mode, email: `${local}@${domain}`, password };
    try {
      const res = await fetchNui<SetupAccountResult>("setupAccount", req, { mockData: mockSetupAccount(req), mockDelay: 700 });
      if (!res?.ok || !res.state) {
        setError(res?.error ?? "UI_SETUP_ACCOUNT_FAILED");
        return;
      }
      const restored = mode === "login" && res.state.setupDone !== false;
      applyPhoneState(dispatch, store.getState(), { ...res.state, setupDone: undefined });
      if (!restored) dispatch(setTheme(pickedTheme));
      dispatch(setSetupAccount(restored ? "restored" : "new"));
      dispatch(goNext("account"));
    } catch {
      setError("UI_SETUP_ACCOUNT_FAILED");
    } finally {
      setBusy(false);
    }
  };

  return { submit, busy, error, valid, clearError: () => setError(null) };
}
