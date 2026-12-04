import { AnimatePresence, motion } from "motion/react";
import { CircleUserRound } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setAccountMode, type AccountMode } from "@/store/setupSlice";
import { useLang } from "@/hooks/useLang";
import { useAnim } from "@/lib/anim";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import Segmented from "@/components/common/Segmented";
import SetupPage from "@/components/setup/SetupPage";
import { useSetupSegmented } from "@/components/setup/setupTheme";
import AccountFields from "@/components/setup/account/AccountFields";
import { accountHint } from "@/components/setup/account/accountRules";
import { useAccountSubmit } from "@/components/setup/account/useAccountSubmit";

export default function AccountStep() {
  const dispatch = useAppDispatch();
  const anim = useAnim();
  const t = useSettingsTheme();
  const lang = useLang();
  const segmented = useSetupSegmented();
  const mode = useAppSelector((s) => s.setup.accountMode);
  const local = useAppSelector((s) => s.setup.email);
  const password = useAppSelector((s) => s.setup.password);
  const confirm = useAppSelector((s) => s.setup.passwordConfirm);
  const { submit, busy, error, valid, clearError } = useAccountSubmit();
  const register = mode === "register";
  const hint = accountHint(local, password, confirm, register, error);

  const pickMode = (next: AccountMode) => {
    clearError();
    dispatch(setAccountMode(next));
  };

  return (
    <SetupPage
      icon={CircleUserRound}
      title={lang(register ? "UI_SETUP_ACCOUNT" : "UI_SETUP_LOGIN")}
      subtitle={lang(register ? "UI_SETUP_ACCOUNT_SUB" : "UI_SETUP_LOGIN_SUB")}
      primary={{ label: lang(register ? "UI_SETUP_CONTINUE" : "UI_SETUP_LOGIN"), onPress: submit, disabled: !valid, busy }}
    >
      <Segmented<AccountMode>
        value={mode}
        options={[
          { value: "register", label: lang("UI_SETUP_TAB_NEW") },
          { value: "login", label: lang("UI_SETUP_LOGIN") },
        ]}
        onChange={pickMode}
        theme={segmented}
        size="sm"
        className="mb-[calc(var(--u)*16)] w-full"
      />
      <AccountFields onSubmit={submit} onEdit={clearError} disabled={busy} />
      <div className="relative mt-[calc(var(--u)*10)] h-[calc(var(--u)*36)] px-[calc(var(--u)*4)]">
        <AnimatePresence initial={false}>
          {hint && (
            <motion.p
              key={`${hint.key}:${hint.danger}`}
              {...anim.setupHint}
              role={hint.danger ? "alert" : undefined}
              className="absolute inset-x-[calc(var(--u)*4)] top-0 text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]"
              style={{ color: hint.danger ? "#ff453a" : t.muted }}
            >
              {lang(hint.key)}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </SetupPage>
  );
}
