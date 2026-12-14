import { useState } from "react";
import { ArrowLeftRight, IdCard, Mail, type LucideIcon } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import Avatar from "@/components/Avatar";
import HandleField, {
  type HandleStatus,
} from "@/components/social/HandleField";
import { useSocialTheme } from "@/components/social/socialTheme";
import AuthPage from "@/components/social/auth/AuthPage";
import AuthButton from "@/components/social/auth/AuthButton";
import AuthField from "@/components/social/auth/AuthField";
import AuthNotice from "@/components/social/auth/AuthNotice";
import { AUTH_LABEL } from "@/components/social/auth/authStyles";
import { NAME_MAX } from "@/components/social/auth/useSignupForm";
import type { SocialAuthBrand } from "@/components/social/auth/authTypes";
import type {
  SocialMailAccount,
  SocialSignupVerifyResponse,
} from "@/types/social";

interface MailConsentProps {
  brand: SocialAuthBrand;
  account: SocialMailAccount;
  suggestedName?: string;
  onBack: () => void;
  onDone: (res: SocialSignupVerifyResponse) => void;
  handleMin?: number;
  handleMax?: number;
}

/** Consent step of "Log in with Mail": what the app gets, and for a new account its name and username. */
export default function MailConsent({
  brand,
  account,
  suggestedName,
  onBack,
  onDone,
  handleMin,
  handleMax,
}: MailConsentProps) {
  const lang = useLang();
  const t = useSocialTheme();
  const existing = account.profile;
  const [name, setName] = useState(suggestedName ?? "");
  const [handle, setHandle] = useState("");
  const [handleStatus, setHandleStatus] = useState<HandleStatus>("idle");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const displayName = name.trim().replace(/\s+/g, " ");
  const valid =
    !!existing || (displayName.length > 0 && handleStatus === "available");
  const { Mark } = brand;

  const submit = () => {
    if (!valid || busy) return;
    setBusy(true);
    setError(null);
    void brand.api
      .mailContinue(
        account.address,
        existing ? undefined : { handle, displayName },
      )
      .catch(() => undefined)
      .then((res) => {
        setBusy(false);
        if (!res?.ok) return setError(res?.error ?? "UI_SOCIAL_MSG_FAILED");
        onDone(res);
      });
  };

  return (
    <AuthPage
      brand={brand}
      title={lang("UI_SOCIAL_AUTH_MAIL_CONSENT_TITLE", brand.name)}
      description={lang(
        existing
          ? "UI_SOCIAL_AUTH_MAIL_CONSENT_LOGIN"
          : "UI_SOCIAL_AUTH_MAIL_CONSENT_NEW",
        brand.name,
      )}
      onBack={onBack}
      footer={
        <>
          {error && <AuthNotice error={lang(error)} />}
          <AuthButton onClick={submit} disabled={!valid} busy={busy}>
            {busy
              ? lang("UI_KIWITTER_LOGGING_IN")
              : lang("UI_SOCIAL_AUTH_CONTINUE")}
          </AuthButton>
          <AuthButton variant="text" onClick={onBack}>
            {lang("UI_CANCEL")}
          </AuthButton>
        </>
      }
    >
      <div className="flex items-center justify-center gap-[calc(var(--u)*14)] pb-[calc(var(--u)*18)]">
        <span
          className="flex size-[calc(var(--u)*52)] items-center justify-center rounded-[calc(var(--u)*14)]"
          style={{ background: `${t.accent}1f` }}
        >
          <Mark color={t.accent} className="size-[calc(var(--u)*26)]" />
        </span>
        <ArrowLeftRight
          className="size-[calc(var(--u)*16)]"
          style={{ color: t.muted }}
          strokeWidth={2.3}
        />
        <span
          className="flex size-[calc(var(--u)*52)] items-center justify-center rounded-[calc(var(--u)*14)]"
          style={{ background: `${t.accent}1f`, color: t.accent }}
        >
          <Mail className="size-[calc(var(--u)*24)]" strokeWidth={2.1} />
        </span>
      </div>
      {existing ? (
        <div
          className="flex items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*18)] p-[calc(var(--u)*12)]"
          style={{ background: t.card }}
        >
          <Avatar
            src={existing.avatarUrl}
            name={existing.displayName}
            initialSize={17}
            className="size-[calc(var(--u)*44)] shrink-0"
          />
          <span className="min-w-0">
            <span
              className="block truncate text-[calc(var(--u)*15)] font-semibold"
              style={{ color: t.text }}
            >
              {existing.displayName}
            </span>
            <span
              className="block truncate text-[calc(var(--u)*13)]"
              style={{ color: t.muted }}
            >
              @{existing.handle}
            </span>
          </span>
        </div>
      ) : (
        <div className="flex flex-col gap-[calc(var(--u)*18)]">
          <AuthField
            label={lang("UI_SOCIAL_AUTH_NAME")}
            value={name}
            onChange={setName}
            placeholder={lang("UI_SOCIAL_AUTH_NAME_PLACEHOLDER")}
            maxLength={NAME_MAX}
            autoComplete="name"
            onEnter={submit}
          />
          <div className="flex flex-col gap-[calc(var(--u)*8)]">
            <span className={AUTH_LABEL} style={{ color: t.text }}>
              {lang("UI_SOCIAL_HANDLE")}
            </span>
            <HandleField
              value={handle}
              onChange={setHandle}
              onStatus={setHandleStatus}
              min={handleMin}
              max={handleMax}
              placeholder={lang("UI_SOCIAL_AUTH_HANDLE_PLACEHOLDER")}
            />
          </div>
        </div>
      )}
      <p
        className="pt-[calc(var(--u)*22)] pb-[calc(var(--u)*4)] text-[calc(var(--u)*13)] font-semibold tracking-[0.02em] uppercase"
        style={{ color: t.muted }}
      >
        {lang("UI_SOCIAL_AUTH_MAIL_SHARES", brand.name)}
      </p>
      <Shared
        icon={IdCard}
        label={lang("UI_SOCIAL_AUTH_MAIL_SHARE_NAME")}
        value={existing ? existing.displayName : displayName || undefined}
      />
      <Shared
        icon={Mail}
        label={lang("UI_SOCIAL_AUTH_MAIL_SHARE_EMAIL")}
        value={account.address}
      />
    </AuthPage>
  );
}

function Shared({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value?: string;
}) {
  const t = useSocialTheme();
  return (
    <div className="flex items-center gap-[calc(var(--u)*12)] py-[calc(var(--u)*10)]">
      <span
        className="flex size-[calc(var(--u)*34)] shrink-0 items-center justify-center rounded-full"
        style={{ background: `${t.accent}1f`, color: t.accent }}
      >
        <Icon className="size-[calc(var(--u)*16)]" strokeWidth={2.2} />
      </span>
      <span className="min-w-0 flex-1">
        <span
          className="block text-[calc(var(--u)*15)] font-medium"
          style={{ color: t.text }}
        >
          {label}
        </span>
        {value && (
          <span
            className="block truncate text-[calc(var(--u)*13)]"
            style={{ color: t.muted }}
          >
            {value}
          </span>
        )}
      </span>
    </div>
  );
}
