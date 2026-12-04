import { useState, type CSSProperties, type Ref } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { useSocialTheme } from "@/components/social/socialTheme";
import IconButton from "@/components/common/IconButton";
import { cn } from "@/lib/utils";
import { AUTH_BOX, AUTH_INPUT, AUTH_LABEL, authBoxStyle } from "@/components/social/auth/authStyles";

export const PASSWORD_MAX = 40;
export const PASSWORD_MIN = 4;

interface PasswordFieldProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  invalid?: boolean;
  onEnter?: () => void;
  inputRef?: Ref<HTMLInputElement>;
  /** "pill" = the sign-in screens' labelled box (AuthField), "filled" = sheet input. */
  variant?: "pill" | "filled";
  autoComplete?: "current-password" | "new-password";
}

/** Password input with a show / hide toggle; spaces are dropped as they are typed. */
export default function PasswordField({ label, value, onChange, placeholder, invalid = false, onEnter, inputRef, variant = "pill", autoComplete = "current-password" }: PasswordFieldProps) {
  const lang = useLang();
  const t = useSocialTheme();
  const [shown, setShown] = useState(false);
  const pill = variant === "pill";
  const toggleLabel = lang(shown ? "UI_SOCIAL_AUTH_HIDE_PASSWORD" : "UI_SOCIAL_AUTH_SHOW_PASSWORD");

  return (
    <label className="flex flex-col gap-[calc(var(--u)*8)]">
      {label && (
        <span className={pill ? AUTH_LABEL : "text-[calc(var(--u)*13)] leading-[1.3] font-medium"} style={{ color: pill ? t.text : t.muted }}>
          {label}
        </span>
      )}
      <span
        className={pill ? cn(AUTH_BOX, "pr-[calc(var(--u)*8)] pl-[calc(var(--u)*16)]") : "flex h-[calc(var(--u)*50)] items-center gap-[calc(var(--u)*6)] rounded-[calc(var(--u)*16)] pr-[calc(var(--u)*8)] pl-[calc(var(--u)*14)]"}
        style={pill ? authBoxStyle(t, invalid) : { background: t.input, boxShadow: invalid ? `inset 0 0 0 1px ${t.danger}` : undefined, "--auth-ph": t.muted } as CSSProperties}
      >
        <input
          ref={inputRef}
          type={shown ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/\s/g, ""))}
          onKeyDown={(e) => e.key === "Enter" && onEnter?.()}
          placeholder={placeholder}
          maxLength={PASSWORD_MAX}
          autoComplete={autoComplete}
          spellCheck={false}
          className={AUTH_INPUT}
          style={{ color: t.text }}
        />
        <IconButton tabIndex={-1} label={toggleLabel} size={34} color={t.muted} side="top" onClick={() => setShown((v) => !v)} className="hover:bg-[var(--auth-eye-hover)]" style={{ "--auth-eye-hover": t.hover } as CSSProperties}>
          {shown ? <EyeOff className="size-[calc(var(--u)*19)]" strokeWidth={2.1} /> : <Eye className="size-[calc(var(--u)*19)]" strokeWidth={2.1} />}
        </IconButton>
      </span>
    </label>
  );
}
