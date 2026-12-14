import { useLang } from "@/hooks/useLang";
import { useAppSelector } from "@/app/hooks";
import { useSocialTheme } from "@/components/social/socialTheme";
import { AUTH_LABEL } from "@/components/social/auth/authStyles";
import HandleField from "@/components/social/HandleField";
import AuthField from "@/components/social/auth/AuthField";
import EmailPicker from "@/components/social/auth/EmailPicker";
import NewPasswordFields from "@/components/social/auth/NewPasswordFields";
import { NAME_MAX, type SignupForm } from "@/components/social/auth/useSignupForm";

interface SignupFieldsProps {
  form: SignupForm;
  app: string;
  handleMin?: number;
  handleMax?: number;
  emailError?: string | null;
  onEnter: () => void;
}

/** E-mail, display name, handle, password twice. */
export default function SignupFields({ form, app, handleMin, handleMax, emailError, onEnter }: SignupFieldsProps) {
  const lang = useLang();
  const t = useSocialTheme();
  const domain = useAppSelector((s) => s.phone.emailDomain) || "tgi.mail";
  return (
    <div className="flex flex-col gap-[calc(var(--u)*18)]">
      <EmailPicker value={form.email} onChange={form.setEmail} addresses={form.addresses} app={app} error={emailError} hint={lang("UI_SOCIAL_AUTH_EMAIL_HINT")} placeholder={lang("UI_SOCIAL_AUTH_EMAIL_PLACEHOLDER", domain)} onEnter={onEnter} />
      <AuthField label={lang("UI_SOCIAL_AUTH_NAME")} value={form.name} onChange={form.setName} placeholder={lang("UI_SOCIAL_AUTH_NAME_PLACEHOLDER")} maxLength={NAME_MAX} autoComplete="name" />
      <div className="flex flex-col gap-[calc(var(--u)*8)]">
        <span className={AUTH_LABEL} style={{ color: t.text }}>
          {lang("UI_SOCIAL_HANDLE")}
        </span>
        <HandleField value={form.handle} onChange={form.setHandle} onStatus={form.setHandleStatus} min={handleMin} max={handleMax} placeholder={lang("UI_SOCIAL_AUTH_HANDLE_PLACEHOLDER")} />
      </div>
      <NewPasswordFields password={form.password} repeat={form.repeat} onPassword={form.setPassword} onRepeat={form.setRepeat} onEnter={onEnter} />
    </div>
  );
}
