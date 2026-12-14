import { useState } from "react";
import { useLang } from "@/hooks/useLang";
import { useSocialTheme } from "@/components/social/socialTheme";
import AuthPage from "@/components/social/auth/AuthPage";
import CodeEntry from "@/components/social/auth/CodeEntry";
import { useCodeFlow } from "@/components/social/auth/useCodeFlow";
import { authFlows, type AuthFlow, type AuthFlowKind } from "@/components/social/auth/authFlowStore";
import type { SocialAuthBrand } from "@/components/social/auth/authTypes";

interface CodeScreenProps<T> {
  brand: SocialAuthBrand;
  kind: AuthFlowKind;
  entry: AuthFlow;
  /** Checks the code; a failed answer is shown on the boxes. */
  verify: (code: string) => Promise<(T & { ok: boolean; error?: string; triesLeft?: number }) | undefined>;
  onVerified: (res: T) => void;
  onBack: () => void;
}

/** "Check your mail": six boxes checked as soon as they are full, Open Mail, resend. */
export default function CodeScreen<T>({ brand, kind, entry, verify, onVerified, onBack }: CodeScreenProps<T>) {
  const lang = useLang();
  const t = useSocialTheme();
  const [busy, setBusy] = useState(false);
  const flow = useCodeFlow(
    () => brand.api.resend(kind, entry.target),
    entry.resendAt,
    (resendAt) => authFlows.set(brand.app, kind, { ...entry, resendAt })
  );

  const check = (code: string) => {
    if (busy) return;
    setBusy(true);
    void verify(code)
      .catch(() => undefined)
      .then((res) => {
        setBusy(false);
        if (flow.handle(res) && res) onVerified(res);
      });
  };

  const [before, after] = lang("UI_SOCIAL_AUTH_CODE_DESC", "\u0000").split("\u0000");

  return (
    <AuthPage
      brand={brand}
      title={lang("UI_SOCIAL_AUTH_CODE_TITLE")}
      description={
        <>
          {before}
          <span className="font-semibold [overflow-wrap:break-word]" style={{ color: t.text }}>
            {entry.masked ?? entry.target}
          </span>
          {after}
        </>
      }
      onBack={onBack}
    >
      <CodeEntry flow={flow} address={entry.target} onComplete={check} busy={busy} />
    </AuthPage>
  );
}
