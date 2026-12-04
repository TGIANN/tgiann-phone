import type { ReactNode, Ref } from "react";
import { useSocialTheme } from "@/components/social/socialTheme";
import { AUTH_BOX, AUTH_INPUT, AUTH_LABEL, authBoxStyle } from "@/components/social/auth/authStyles";

interface AuthFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  maxLength: number;
  invalid?: boolean;
  onEnter?: () => void;
  inputRef?: Ref<HTMLInputElement>;
  type?: "text" | "email";
  autoComplete?: string;
  /** Text before the input (the handle's "@"). */
  prefix?: ReactNode;
  /** Icon button at the right end of the box. */
  trailing?: ReactNode;
}

/** Label over a filled input box. */
export default function AuthField({ label, value, onChange, placeholder, maxLength, invalid = false, onEnter, inputRef, type = "text", autoComplete = "off", prefix, trailing }: AuthFieldProps) {
  const t = useSocialTheme();
  return (
    <label className="flex flex-col gap-[calc(var(--u)*8)]">
      <span className={AUTH_LABEL} style={{ color: t.text }}>
        {label}
      </span>
      <span className={`${AUTH_BOX} pl-[calc(var(--u)*16)] ${trailing ? "pr-[calc(var(--u)*8)]" : "pr-[calc(var(--u)*16)]"}`} style={authBoxStyle(t, invalid)}>
        {prefix}
        <input
          ref={inputRef}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "Enter") onEnter?.();
          }}
          placeholder={placeholder}
          maxLength={maxLength}
          autoComplete={autoComplete}
          spellCheck={false}
          aria-invalid={invalid}
          className={AUTH_INPUT}
          style={{ color: t.text }}
        />
        {trailing}
      </span>
    </label>
  );
}
