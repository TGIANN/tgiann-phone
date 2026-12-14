import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useLang } from "@/hooks/useLang";
import { useAppSelector } from "@/app/hooks";
import { useAnim } from "@/lib/anim";
import { SHEET_TITLE_H } from "@/components/Sheet";
import { useSocialTheme } from "@/components/social/socialTheme";
import AuthButton from "@/components/social/auth/AuthButton";
import AuthNotice from "@/components/social/auth/AuthNotice";
import CodeEntry from "@/components/social/auth/CodeEntry";
import EmailPicker from "@/components/social/auth/EmailPicker";
import { isEmail, RESEND_SECONDS } from "@/components/social/auth/authErrors";
import { useCodeFlow } from "@/components/social/auth/useCodeFlow";
import { authFlows, useAuthFlow, type AuthFlow } from "@/components/social/auth/authFlowStore";
import type { SocialAuthBrand } from "@/components/social/auth/authTypes";
import type { SocialEmailResponse } from "@/types/social";

interface EmailSheetBodyProps {
  brand: SocialAuthBrand;
  current: string | null;
  active: boolean;
  onSaved: (res: SocialEmailResponse & { email: string }) => void;
}

/** Step 1 picks the address and mails the code, step 2 checks it; steps slide sideways. */
export default function EmailSheetBody({ brand, current, active, onSaved }: EmailSheetBodyProps) {
  const lang = useLang();
  const t = useSocialTheme();
  const anim = useAnim();
  const domain = useAppSelector((s) => s.phone.emailDomain) || "tgi.mail";
  const [addresses, setAddresses] = useState<string[] | null>(null);
  const [email, setEmail] = useState("");
  const sent = useAuthFlow(brand.app, "email");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ key: string; arg: string | number } | null>(null);

  useEffect(() => {
    let alive = true;
    brand.api
      .emailOptions()
      .then((res) => {
        if (!alive) return;
        const list = Array.isArray(res?.addresses) ? res.addresses.filter((a) => typeof a === "string" && a !== current) : [];
        setAddresses(list);
        setEmail((cur) => cur || list[0] || "");
      })
      .catch(() => alive && setAddresses([]));
    return () => {
      alive = false;
    };
  }, [brand.api, current]);

  const same = !!current && email === current;
  const canSend = !busy && isEmail(email) && !same;

  const send = () => {
    if (!canSend) return;
    const target = email;
    setBusy(true);
    setError(null);
    void brand.api
      .emailStart(target)
      .catch(() => undefined)
      .then((res) => {
        setBusy(false);
        if (!res?.ok) return setError({ key: res?.error ?? "UI_SOCIAL_MSG_FAILED", arg: res?.resendIn ?? "" });
        authFlows.set(brand.app, "email", { target: res.email ?? target, masked: res.maskedEmail ?? target, resendAt: Date.now() + (res.resendIn ?? RESEND_SECONDS) * 1000 });
      });
  };

  const emailError = same ? lang("UI_SOCIAL_AUTH_EMAIL_SAME") : error?.key.includes("_EMAIL_") ? lang(error.key) : null;
  const otherError = error && !error.key.includes("_EMAIL_") ? lang(error.key, error.arg) : null;
  const dir = sent ? 1 : -1;

  return (
    <div className="overflow-hidden px-[calc(var(--u)*16)] pb-[calc(var(--u)*34)]" style={{ paddingTop: `calc(var(--u) * ${SHEET_TITLE_H + 4})` }}>
      <AnimatePresence initial={false} mode="wait" custom={dir}>
        {sent ? (
          <motion.div key="code" custom={dir} {...anim.setupStep}>
            <EmailCodeStep brand={brand} sent={sent} active={active} onSaved={onSaved} onChangeAddress={() => authFlows.set(brand.app, "email", null)} />
          </motion.div>
        ) : (
          <motion.div key="pick" custom={dir} {...anim.setupStep} className="flex flex-col gap-[calc(var(--u)*12)]">
            <p className="px-[calc(var(--u)*4)] text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] text-pretty" style={{ color: t.muted }}>
              {current ? lang("UI_SOCIAL_AUTH_EMAIL_CURRENT", current) : lang("UI_SOCIAL_AUTH_EMAIL_SHEET_DESC")}
            </p>
            <EmailPicker
              value={email}
              onChange={(v) => {
                setError(null);
                setEmail(v);
              }}
              addresses={addresses}
              app={brand.app}
              error={emailError}
              hint={lang("UI_SOCIAL_AUTH_EMAIL_HINT")}
              placeholder={lang("UI_SOCIAL_AUTH_EMAIL_PLACEHOLDER", domain)}
              onEnter={send}
            />
            {otherError && <AuthNotice error={otherError} />}
            <AuthButton onClick={send} disabled={!canSend} busy={busy}>
              {busy ? lang("UI_SOCIAL_AUTH_SENDING") : lang("UI_SOCIAL_AUTH_SEND_CODE")}
            </AuthButton>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function EmailCodeStep({ brand, sent, active, onSaved, onChangeAddress }: { brand: SocialAuthBrand; sent: AuthFlow; active: boolean; onSaved: EmailSheetBodyProps["onSaved"]; onChangeAddress: () => void }) {
  const lang = useLang();
  const t = useSocialTheme();
  const [busy, setBusy] = useState(false);
  const flow = useCodeFlow(
    () => brand.api.resend("email", sent.target),
    sent.resendAt,
    (resendAt) => authFlows.set(brand.app, "email", { ...sent, resendAt })
  );

  const check = (code: string) => {
    if (busy) return;
    setBusy(true);
    void brand.api
      .emailVerify(sent.target, code)
      .catch(() => undefined)
      .then((res) => {
        setBusy(false);
        if (!flow.handle(res) || !res) return;
        authFlows.set(brand.app, "email", null);
        onSaved({ ...res, email: res.email ?? sent.target });
      });
  };

  return (
    <div className="flex flex-col gap-[calc(var(--u)*12)]">
      <p className="px-[calc(var(--u)*4)] text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] text-pretty" style={{ color: t.muted }}>
        {lang("UI_SOCIAL_AUTH_CODE_DESC", sent.masked ?? sent.target)}
      </p>
      <CodeEntry flow={flow} address={sent.target} onComplete={check} busy={busy} active={active} />
      <AuthButton variant="text" onClick={onChangeAddress}>
        {lang("UI_SOCIAL_AUTH_CHANGE_ADDRESS")}
      </AuthButton>
    </div>
  );
}
