import { useLang } from "@/hooks/useLang";
import PasswordField from "@/components/social/auth/PasswordField";
import AuthNotice from "@/components/social/auth/AuthNotice";

interface NewPasswordFieldsProps {
  password: string;
  repeat: string;
  onPassword: (value: string) => void;
  onRepeat: (value: string) => void;
  onEnter?: () => void;
  label?: string;
  /** Rules line shown while the two fields agree. */
  hint?: string;
}

/** Password + repeat for a new password, with the rules hint that turns into the mismatch line. */
export default function NewPasswordFields({ password, repeat, onPassword, onRepeat, onEnter, label, hint }: NewPasswordFieldsProps) {
  const lang = useLang();
  const mismatch = repeat.length > 0 && repeat !== password;

  return (
    <div className="flex flex-col gap-[calc(var(--u)*18)]">
      <PasswordField label={label ?? lang("UI_SOCIAL_AUTH_PASSWORD")} value={password} onChange={onPassword} placeholder={lang("UI_SOCIAL_AUTH_ENTER_PASSWORD")} autoComplete="new-password" onEnter={onEnter} />
      <div className="flex flex-col gap-[calc(var(--u)*8)]">
        <PasswordField label={lang("UI_SOCIAL_AUTH_REPEAT_PASSWORD")} value={repeat} onChange={onRepeat} placeholder={lang("UI_SOCIAL_AUTH_ENTER_PASSWORD_AGAIN")} autoComplete="new-password" invalid={mismatch} onEnter={onEnter} />
        <AuthNotice error={mismatch ? lang("UI_SOCIAL_AUTH_PASSWORD_MISMATCH") : null} hint={hint ?? lang("UI_SOCIAL_AUTH_CREATE_PASSWORD_HINT")} />
      </div>
    </div>
  );
}
