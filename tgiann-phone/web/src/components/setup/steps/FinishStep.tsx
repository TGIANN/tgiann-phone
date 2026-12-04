import { useState } from "react";
import { useStore } from "react-redux";
import { fetchNui } from "@/lib/nui";
import { Check, UserRoundCheck } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import type { RootState } from "@/app/store";
import type { PhoneStatePayload } from "@/types/phone";
import { applyPhoneState } from "@/lib/phoneState";
import { setPin } from "@/store/phoneSlice";
import { useLang } from "@/hooks/useLang";
import { closeWizard } from "@/components/setup/setupNav";
import SetupPage from "@/components/setup/SetupPage";
import { mockSetupComplete } from "@/dev/mockSetup";

interface SetupCompleteResult {
  ok: boolean;
  state?: PhoneStatePayload;
}

export default function FinishStep() {
  const dispatch = useAppDispatch();
  const store = useStore<RootState>();
  const lang = useLang();
  const restored = useAppSelector((s) => s.setup.account === "restored");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const complete = async () => {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    const { setup, settings } = store.getState();
    const req = { pin: setup.pin, theme: settings.theme, lockScreens: settings.lockScreens, lockScreenId: settings.lockScreenId, hideNotifContentOnLock: settings.hideNotifContentOnLock, motionLevel: settings.motionLevel };
    try {
      const res = await fetchNui<SetupCompleteResult>("setupComplete", req, { mockData: mockSetupComplete(req), mockDelay: 600 });
      if (!res?.ok) throw new Error();
      if (res.state) applyPhoneState(dispatch, store.getState(), res.state);
      else dispatch(setPin(req.pin));
      dispatch(closeWizard());
    } catch {
      setFailed(true);
      setBusy(false);
    }
  };

  return (
    <SetupPage
      icon={restored ? UserRoundCheck : Check}
      iconBg="#34c759"
      title={lang(restored ? "UI_SETUP_WELCOME_BACK" : "UI_SETUP_DONE")}
      subtitle={lang(restored ? "UI_SETUP_WELCOME_BACK_SUB" : "UI_SETUP_DONE_SUB")}
      note={failed ? <span style={{ color: "#ff453a" }}>{lang("UI_SETUP_FINISH_FAILED")}</span> : undefined}
      primary={{ label: lang("UI_SETUP_GET_STARTED"), onPress: restored ? () => dispatch(closeWizard()) : complete, busy }}
      centered
    />
  );
}
