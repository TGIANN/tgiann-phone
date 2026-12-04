import { useEffect, useRef, useState } from "react";
import { useLang } from "@/hooks/useLang";
import { useSocialTheme } from "@/components/social/socialTheme";
import AuthPage from "@/components/social/auth/AuthPage";
import AuthButton from "@/components/social/auth/AuthButton";
import CodeEntry from "@/components/social/auth/CodeEntry";
import NewPasswordFields from "@/components/social/auth/NewPasswordFields";
import { PASSWORD_MIN } from "@/components/social/auth/PasswordField";
import { CODE_LENGTH } from "@/components/social/auth/authErrors";
import { authFlows, type AuthFlow } from "@/components/social/auth/authFlowStore";
import { useCodeFlow } from "@/components/social/auth/useCodeFlow";
import type { SocialAuthBrand } from "@/components/social/auth/authTypes";

interface ResetFinishProps {
  brand: SocialAuthBrand;
  /** `target` = the typed login; `masked` null = nothing was sent (no such account or no e-mail), undefined = opened from the mail itself. */
  entry: AuthFlow;
  onBack: () => void;
  /** Password changed; gets the account's handle. */
  onDone: (handle: string) => void;
}

/** Code from the reset mail + the new password twice. */
export default function ResetFinish({ brand, entry, onBack, onDone }: ResetFinishProps) {
  const { target: login, masked } = entry;
  const initialCode = entry.code ?? "";
  const lang = useLang();
  const t = useSocialTheme();
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [busy, setBusy] = useState(false);
  const flow = useCodeFlow(
    () => brand.api.resend("reset", login),
    entry.resendAt,
    (resendAt) => authFlows.set(brand.app, "reset", { ...entry, code: undefined, resendAt }),
    initialCode
  );
  const fieldsRef = useRef<HTMLDivElement>(null);
  const focusPassword = () => fieldsRef.current?.querySelector("input")?.focus({ preventScroll: true });

  useEffect(() => {
    if (!initialCode) return;
    const id = window.setTimeout(() => fieldsRef.current?.querySelector("input")?.focus({ preventScroll: true }), 420);
    return () => window.clearTimeout(id);
  }, [initialCode]);

  const canSave = !busy && !flow.dead && flow.code.length === CODE_LENGTH && password.length >= PASSWORD_MIN && repeat === password;

  const save = () => {
    if (!canSave) return;
    setBusy(true);
    void brand.api
      .resetFinish(login, flow.code, password)
      .catch(() => undefined)
      .then((res) => {
        setBusy(false);
        if (flow.handle(res)) onDone(res?.login ?? login);
      });
  };

  const description =
    masked === undefined ? (
      lang("UI_SOCIAL_AUTH_RESET_LINK_DESC")
    ) : masked === null ? (
      lang("UI_SOCIAL_AUTH_RESET_SENT")
    ) : (
      <>
        {lang("UI_SOCIAL_AUTH_RESET_SENT_TO")}{" "}
        <span className="font-semibold [overflow-wrap:break-word]" style={{ color: t.text }}>
          {masked}
        </span>
      </>
    );

  return (
    <AuthPage
      brand={brand}
      title={lang("UI_SOCIAL_AUTH_RESET_NEW_TITLE")}
      description={description}
      onBack={onBack}
      footer={
        <AuthButton onClick={save} disabled={!canSave} busy={busy}>
          {busy ? lang("UI_SOCIAL_AUTH_VERIFYING") : lang("UI_SOCIAL_AUTH_SAVE_PASSWORD")}
        </AuthButton>
      }
    >
      <div className="flex flex-col gap-[calc(var(--u)*8)]">
        <span className="text-[calc(var(--u)*17)] leading-[1.3] font-bold" style={{ color: t.text }}>
          {lang("UI_SOCIAL_AUTH_CODE_LABEL")}
        </span>
        <CodeEntry flow={flow} active={!initialCode} onComplete={focusPassword} />
      </div>
      <div ref={fieldsRef} className="mt-[calc(var(--u)*12)]">
        <NewPasswordFields password={password} repeat={repeat} onPassword={setPassword} onRepeat={setRepeat} onEnter={save} label={lang("UI_SOCIAL_AUTH_NEW_PASSWORD")} hint={lang("UI_SOCIAL_AUTH_RESET_PASSWORD_HINT")} />
      </div>
    </AuthPage>
  );
}
