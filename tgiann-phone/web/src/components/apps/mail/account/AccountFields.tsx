import type { Ref } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import IconButton from "@/components/common/IconButton";
import { cn } from "@/lib/utils";
import { useMailTheme } from "@/components/apps/mail/mailTheme";

const box = "flex h-[calc(var(--u)*50)] items-center rounded-[calc(var(--u)*14)] border px-[calc(var(--u)*14)] transition-colors duration-150";

interface AddressFieldProps {
  value: string;
  onChange: (value: string) => void;
  domain: string;
  invalid: boolean;
  autoFocus: boolean;
  onSubmit: () => void;
}

/** Local part input with the server domain as a fixed suffix; keeps to a-z 0-9 . _ - */
export function AddressField({ value, onChange, domain, invalid, autoFocus, onSubmit }: AddressFieldProps) {
  const t = useMailTheme();
  const lang = useLang();
  return (
    <label className={cn(box, "focus-within:border-[var(--mail-focus)]")} style={{ background: t.field, borderColor: invalid ? t.danger : "transparent", "--mail-focus": invalid ? t.danger : t.accent } as React.CSSProperties}>
      <input
        value={value}
        autoFocus={autoFocus}
        spellCheck={false}
        autoComplete="off"
        maxLength={30}
        aria-label={lang("UI_MAIL_ADDRESS")}
        aria-invalid={invalid}
        placeholder={lang("UI_MAIL_ADDRESS_PLACEHOLDER")}
        onChange={(e) => onChange(e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, ""))}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Enter") onSubmit();
        }}
        className="min-w-0 flex-1 bg-transparent text-[calc(var(--u)*16)] outline-none placeholder:text-[var(--mail-ph)]"
        style={{ color: t.text, "--mail-ph": t.faint } as React.CSSProperties}
      />
      <span className="max-w-[55%] shrink-0 truncate text-[calc(var(--u)*16)]" style={{ color: t.muted }}>
        @{domain}
      </span>
    </label>
  );
}

interface PasswordFieldProps {
  value: string;
  onChange: (value: string) => void;
  invalid: boolean;
  onSubmit: () => void;
  visible: boolean;
  /** Renders the show / hide toggle; a field without it follows the shared visibility. */
  onToggleVisible?: () => void;
  labelKey?: string;
  inputRef?: Ref<HTMLInputElement>;
}

/** Password input; the show / hide state is owned by the form so a repeat field can share it. */
export function PasswordField({ value, onChange, invalid, onSubmit, visible, onToggleVisible, labelKey = "UI_MAIL_PASSWORD", inputRef }: PasswordFieldProps) {
  const t = useMailTheme();
  const lang = useLang();
  const toggleLabel = lang(visible ? "UI_MAIL_HIDE_PASSWORD" : "UI_MAIL_SHOW_PASSWORD");
  return (
    <label className={cn(box, onToggleVisible && "pr-[calc(var(--u)*6)]", "focus-within:border-[var(--mail-focus)]")} style={{ background: t.field, borderColor: invalid ? t.danger : "transparent", "--mail-focus": invalid ? t.danger : t.accent } as React.CSSProperties}>
      <input
        ref={inputRef}
        type={visible ? "text" : "password"}
        value={value}
        maxLength={40}
        spellCheck={false}
        autoComplete="off"
        aria-label={lang(labelKey)}
        aria-invalid={invalid}
        placeholder={lang(labelKey)}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Enter") onSubmit();
        }}
        className="min-w-0 flex-1 bg-transparent text-[calc(var(--u)*16)] outline-none placeholder:text-[var(--mail-ph)]"
        style={{ color: t.text, "--mail-ph": t.faint } as React.CSSProperties}
      />
      {onToggleVisible && (
        <IconButton tabIndex={-1} label={toggleLabel} size={38} side="left" color={t.muted} onClick={(e) => {
          e.preventDefault();
          onToggleVisible();
        }}>
          {visible ? <EyeOff className="size-[calc(var(--u)*18)]" strokeWidth={2} /> : <Eye className="size-[calc(var(--u)*18)]" strokeWidth={2} />}
        </IconButton>
      )}
    </label>
  );
}
