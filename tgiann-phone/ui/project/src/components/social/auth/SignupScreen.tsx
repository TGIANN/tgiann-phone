import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useLang } from "@/hooks/useLang";
import { useAnim } from "@/lib/anim";
import AuthPage from "@/components/social/auth/AuthPage";
import AuthButton from "@/components/social/auth/AuthButton";
import AuthNotice from "@/components/social/auth/AuthNotice";
import SignupFields from "@/components/social/auth/SignupFields";
import CodeScreen from "@/components/social/auth/CodeScreen";
import { authFlows, useAuthFlow } from "@/components/social/auth/authFlowStore";
import { useSignupForm } from "@/components/social/auth/useSignupForm";
import { RESEND_SECONDS } from "@/components/social/auth/authErrors";
import type { SocialAuthBrand } from "@/components/social/auth/authTypes";
import type { SocialSignupVerifyResponse } from "@/types/social";

interface SignupScreenProps {
  brand: SocialAuthBrand;
  onBack?: () => void;
  /** Right code: the new account's session snapshot. */
  onDone: (res: SocialSignupVerifyResponse) => void;
  handleMin?: number;
  handleMax?: number;
}

/** New account in two steps: the form mails a code to the picked address, the code screen slides over it and signs in. */
export default function SignupScreen({ brand, onBack, onDone, handleMin, handleMax }: SignupScreenProps) {
  const lang = useLang();
  const anim = useAnim();
  const form = useSignupForm(brand.api);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ key: string; arg: string | number } | null>(null);
  const entry = useAuthFlow(brand.app, "signup");

  const submit = () => {
    if (!form.valid || busy) return;
    const input = form.input;
    setBusy(true);
    setError(null);
    void brand.api
      .signupStart(input)
      .catch(() => undefined)
      .then((res) => {
        setBusy(false);
        if (!res?.ok) return setError({ key: res?.error ?? "UI_SOCIAL_MSG_FAILED", arg: res?.resendIn ?? "" });
        authFlows.set(brand.app, "signup", { target: input.email, masked: res.maskedEmail ?? input.email, resendAt: Date.now() + (res.resendIn ?? RESEND_SECONDS) * 1000 });
      });
  };

  const emailError = error?.key.includes("_EMAIL_") ? lang(error.key) : null;
  const otherError = error && !emailError ? lang(error.key, error.arg) : null;
  const leaveCode = () => authFlows.set(brand.app, "signup", null);

  return (
    <div className="absolute inset-0 overflow-hidden">
      <AuthPage
        brand={brand}
        title={lang("UI_SOCIAL_AUTH_SIGNUP_TITLE", brand.name)}
        description={lang("UI_SOCIAL_AUTH_SIGNUP_DESC")}
        onBack={onBack}
        footer={
          <>
            {otherError && <AuthNotice error={otherError} />}
            <AuthButton onClick={submit} disabled={!form.valid} busy={busy}>
              {busy ? lang("UI_SOCIAL_AUTH_SENDING") : lang("UI_SOCIAL_AUTH_CONTINUE")}
            </AuthButton>
          </>
        }
      >
        <SignupFields
          form={{
            ...form,
            setEmail: (v) => {
              setError(null);
              form.setEmail(v);
            },
          }}
          app={brand.app}
          handleMin={handleMin}
          handleMax={handleMax}
          emailError={emailError}
          onEnter={submit}
        />
      </AuthPage>
      <AnimatePresence initial={false}>
        {entry && (
          <motion.div key="code" {...anim.navPush} className="absolute inset-0 z-10">
            <CodeScreen
              brand={brand}
              kind="signup"
              entry={entry}
              verify={(code) => brand.api.signupVerify(entry.target, code)}
              onVerified={(res) => {
                leaveCode();
                onDone(res);
              }}
              onBack={leaveCode}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
