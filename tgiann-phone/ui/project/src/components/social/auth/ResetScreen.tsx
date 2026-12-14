import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useLang } from "@/hooks/useLang";
import { useAnim } from "@/lib/anim";
import { useSheetFocus } from "@/hooks/useSheetFocus";
import AuthPage from "@/components/social/auth/AuthPage";
import AuthField from "@/components/social/auth/AuthField";
import AuthButton from "@/components/social/auth/AuthButton";
import AuthNotice from "@/components/social/auth/AuthNotice";
import ResetFinish from "@/components/social/auth/ResetFinish";
import { EMAIL_MAX, RESEND_SECONDS } from "@/components/social/auth/authErrors";
import { authFlows, useAuthFlow } from "@/components/social/auth/authFlowStore";
import type { SocialAuthBrand } from "@/components/social/auth/authTypes";

interface ResetScreenProps {
  brand: SocialAuthBrand;
  /** Prefilled from the login form; a pending reset (sent code, or the mail's button) wins. */
  initialLogin?: string;
  onBack: () => void;
  /** Password changed: back to log in with this login filled in. */
  onDone: (login: string) => void;
  /** Button of the done page; "Back to log in" by default. */
  doneLabel?: string;
}

/** Forgot password: username or e-mail, then the mailed code + new password, then the done note. */
export default function ResetScreen({ brand, initialLogin = "", onBack, onDone, doneLabel }: ResetScreenProps) {
  const lang = useLang();
  const anim = useAnim();
  const entry = useAuthFlow(brand.app, "reset");
  const [login, setLogin] = useState(() => entry?.target ?? initialLogin);
  const [done, setDone] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useSheetFocus<HTMLInputElement>(!entry, 420);
  const clean = login.trim().replace(/^@/, "");

  const finish = (handle: string) => {
    authFlows.set(brand.app, "reset", null);
    onDone(handle);
  };

  const leave = () => {
    authFlows.set(brand.app, "reset", null);
    onBack();
  };

  const submit = () => {
    if (busy || clean.length === 0) return;
    setBusy(true);
    setError(null);
    void brand.api
      .resetStart(clean)
      .catch(() => undefined)
      .then((res) => {
        setBusy(false);
        if (!res?.ok) return setError(res?.error ?? "UI_SOCIAL_MSG_FAILED");
        authFlows.set(brand.app, "reset", { target: clean, masked: res.maskedEmail ?? null, resendAt: Date.now() + (res.resendIn ?? RESEND_SECONDS) * 1000 });
      });
  };

  return (
    <div className="absolute inset-0 overflow-hidden">
      <AuthPage
        brand={brand}
        title={lang("UI_SOCIAL_AUTH_RESET_TITLE")}
        description={lang("UI_SOCIAL_AUTH_RESET_DESC", brand.name)}
        onBack={leave}
        footer={
          <AuthButton onClick={submit} disabled={clean.length === 0} busy={busy}>
            {busy ? lang("UI_SOCIAL_AUTH_SENDING") : lang("UI_SOCIAL_AUTH_SEND_CODE")}
          </AuthButton>
        }
      >
        <AuthField label={lang("UI_SOCIAL_AUTH_LOGIN_LABEL")} value={login} onChange={(v) => setLogin(v.replace(/\s/g, ""))} placeholder={lang("UI_SOCIAL_AUTH_LOGIN_PLACEHOLDER")} maxLength={EMAIL_MAX} inputRef={inputRef} onEnter={submit} invalid={!!error} />
        <AuthNotice error={error ? lang(error, "") : null} />
      </AuthPage>
      <AnimatePresence initial={false}>
        {entry && (
          <motion.div key="finish" {...anim.navPush} className="absolute inset-0 z-10">
            <ResetFinish
              key={entry.link ?? 0}
              brand={brand}
              entry={entry}
              onBack={() => authFlows.set(brand.app, "reset", null)}
              onDone={(handle) => {
                setLogin(handle);
                setDone(handle);
              }}
            />
          </motion.div>
        )}
        {done !== null && (
          <motion.div key="done" {...anim.navPush} className="absolute inset-0 z-20">
            <AuthPage
              brand={brand}
              title={lang("UI_SOCIAL_AUTH_RESET_DONE_TITLE")}
              description={lang("UI_SOCIAL_AUTH_RESET_DONE_DESC")}
              onBack={() => finish(done)}
              footer={<AuthButton onClick={() => finish(done)}>{doneLabel ?? lang("UI_SOCIAL_AUTH_BACK_TO_LOGIN")}</AuthButton>}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
