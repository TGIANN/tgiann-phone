import { useState, type CSSProperties, type Ref } from "react";
import { Eye, EyeOff } from "lucide-react";
import IconButton from "@/components/common/IconButton";
import { useLang } from "@/hooks/useLang";
import { DL } from "@/components/deviceLock/deviceLockTheme";

interface PasswordFieldProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  invalid: boolean;
  disabled: boolean;
  inputRef?: Ref<HTMLInputElement>;
}

const MAX_LENGTH = 40;

export default function PasswordField({ value, onChange, onSubmit, invalid, disabled, inputRef }: PasswordFieldProps) {
  const t = useLang();
  const [shown, setShown] = useState(false);
  const toggleLabel = t(shown ? "UI_DEVICE_HIDE_PASSWORD" : "UI_DEVICE_SHOW_PASSWORD");

  return (
    <div
      className="flex h-[calc(var(--u)*52)] items-center gap-[calc(var(--u)*6)] rounded-[calc(var(--u)*14)] border pr-[calc(var(--u)*8)] pl-[calc(var(--u)*16)] transition-colors duration-150 focus-within:border-[var(--dl-focus)]"
      style={{ background: DL.field, borderColor: invalid ? DL.danger : DL.border, "--dl-focus": invalid ? DL.danger : DL.fieldFocus } as CSSProperties}
    >
      <input
        ref={inputRef}
        value={value}
        onChange={(e) => onChange(e.target.value.slice(0, MAX_LENGTH))}
        onKeyDown={(e) => {
          if (e.key === "Enter") onSubmit();
        }}
        type={shown ? "text" : "password"}
        placeholder={t("UI_DEVICE_PASSWORD")}
        aria-label={t("UI_DEVICE_PASSWORD")}
        aria-invalid={invalid}
        disabled={disabled}
        spellCheck={false}
        autoComplete="off"
        className="min-w-0 flex-1 bg-transparent text-[calc(var(--u)*16)] leading-[calc(var(--u)*22)] outline-none placeholder:text-[var(--dl-faint)] disabled:opacity-60"
        style={{ color: DL.text, "--dl-faint": DL.faint } as CSSProperties}
      />
      <IconButton
        tabIndex={-1}
        label={toggleLabel}
        size={36}
        side="top"
        color={DL.muted}
        onClick={() => setShown((v) => !v)}
        className="outline-none hover:bg-[var(--dl-hover)]"
        style={{ "--dl-hover": DL.button, "--dl-ring": DL.accent } as CSSProperties}
      >
        {shown ? <EyeOff className="w-[calc(var(--u)*18)]" strokeWidth={2} /> : <Eye className="w-[calc(var(--u)*18)]" strokeWidth={2} />}
      </IconButton>
    </div>
  );
}
