import { useState, type CSSProperties } from "react";
import { useLang } from "@/hooks/useLang";
import { useSheetFocus } from "@/hooks/useSheetFocus";
import { useSocialTheme } from "@/components/social/socialTheme";
import AuthField from "@/components/social/auth/AuthField";
import AuthButton from "@/components/social/auth/AuthButton";
import AuthNotice from "@/components/social/auth/AuthNotice";
import PasswordField from "@/components/social/auth/PasswordField";
import { EMAIL_MAX } from "@/components/social/auth/authErrors";
import { useKiwitterAccount } from "@/components/apps/kiwitter/useKiwitterAccount";

interface LoginFieldsProps {
  active: boolean;
  submitLabel?: string;
  initialLogin?: string;
  /** Shows "Forgot password?" under the password; gets what was typed as the login. */
  onForgot?: (login: string) => void;
}

/** Username or e-mail + password, one generic error line, Log in. `active` focuses the first field. */
export default function LoginFields({
  active,
  submitLabel,
  initialLogin = "",
  onForgot,
}: LoginFieldsProps) {
  const lang = useLang();
  const t = useSocialTheme();
  const { busy, login } = useKiwitterAccount();
  const [value, setValue] = useState(initialLogin);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const loginRef = useSheetFocus<HTMLInputElement>(active && !initialLogin);
  const passwordRef = useSheetFocus<HTMLInputElement>(active && !!initialLogin);

  const clean = value.trim().replace(/^@/, "");
  const canSubmit = !busy && clean.length > 0 && password.length > 0;

  const submit = () => {
    if (!canSubmit) return;
    setError(null);
    void login(clean, password).then((err) => {
      if (!err) return;
      setError(err);
      setPassword("");
      passwordRef.current?.focus();
    });
  };

  const edit = (set: (value: string) => void) => (next: string) => {
    set(next);
    if (error) setError(null);
  };

  return (
    <div className="flex flex-col gap-[calc(var(--u)*18)]">
      <AuthField
        label={lang("UI_SOCIAL_AUTH_LOGIN_LABEL")}
        value={value}
        onChange={edit((next) => setValue(next.replace(/\s/g, "")))}
        placeholder={lang("UI_SOCIAL_AUTH_LOGIN_PLACEHOLDER")}
        maxLength={EMAIL_MAX}
        inputRef={loginRef}
        invalid={error !== null}
        autoComplete="username"
      />
      <div className="flex flex-col gap-[calc(var(--u)*6)]">
        <PasswordField
          label={lang("UI_SOCIAL_AUTH_PASSWORD")}
          value={password}
          onChange={edit(setPassword)}
          placeholder={lang("UI_SOCIAL_AUTH_ENTER_PASSWORD")}
          invalid={error !== null}
          onEnter={submit}
          inputRef={passwordRef}
        />
        {onForgot && (
          <button
            type="button"
            onClick={() => onForgot(clean)}
            className="-mr-[calc(var(--u)*8)] self-end rounded-full px-[calc(var(--u)*8)] py-[calc(var(--u)*6)] text-[calc(var(--u)*14)] font-semibold transition duration-150 hover:bg-[var(--kiwitter-forgot-hover)] active:scale-96"
            style={
              {
                color: t.accent,
                outlineColor: t.accent,
                "--kiwitter-forgot-hover": t.hover,
              } as CSSProperties
            }
          >
            {lang("UI_SOCIAL_AUTH_FORGOT")}
          </button>
        )}
      </div>
      <AuthNotice
        error={error ? lang(error) : null}
        className="-mt-[calc(var(--u)*10)]"
      />
      <AuthButton onClick={submit} disabled={!canSubmit} busy={busy}>
        {busy
          ? lang("UI_KIWITTER_LOGGING_IN")
          : (submitLabel ?? lang("UI_KIWITTER_LOG_IN"))}
      </AuthButton>
    </div>
  );
}
