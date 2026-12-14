import { useState, type CSSProperties } from "react";
import { ChevronDown, List } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { useSocialTheme } from "@/components/social/socialTheme";
import IconButton from "@/components/common/IconButton";
import AuthField from "@/components/social/auth/AuthField";
import AuthNotice from "@/components/social/auth/AuthNotice";
import EmailPickerSheet from "@/components/social/auth/EmailPickerSheet";
import { EMAIL_MAX, isEmail } from "@/components/social/auth/authErrors";
import { AUTH_BOX, AUTH_LABEL, authBoxStyle } from "@/components/social/auth/authStyles";
import { cn } from "@/lib/utils";

interface EmailPickerProps {
  value: string;
  onChange: (value: string) => void;
  /** Mailboxes signed in on this phone; null while loading. */
  addresses: string[] | null;
  /** Registered app theme key for the sheet. */
  app: string;
  error?: string | null;
  hint: string;
  /** Typed-address placeholder ("name@domain"). */
  placeholder: string;
  onEnter?: () => void;
}

/** E-mail of an account: one of the phone's mailboxes from a sheet, or a typed address. */
export default function EmailPicker({ value, onChange, addresses, app, error, hint, placeholder, onEnter }: EmailPickerProps) {
  const lang = useLang();
  const t = useSocialTheme();
  const [typing, setTyping] = useState(false);
  const [sheet, setSheet] = useState(false);
  const hasList = (addresses?.length ?? 0) > 0;
  const custom = typing || (addresses !== null && !hasList);
  const typedBad = custom && value.length > 0 && !isEmail(value);
  const shownError = error ?? (typedBad ? lang("UI_SOCIAL_AUTH_EMAIL_INVALID") : null);

  const pickFromList = () => {
    setTyping(false);
    onChange(addresses?.[0] ?? "");
  };

  return (
    <div className="flex flex-col gap-[calc(var(--u)*4)]">
      {custom ? (
        <AuthField
          label={lang("UI_SOCIAL_AUTH_EMAIL")}
          type="email"
          autoComplete="email"
          value={value}
          onChange={(v) => onChange(v.replace(/\s/g, "").toLowerCase())}
          placeholder={placeholder}
          maxLength={EMAIL_MAX}
          invalid={!!shownError}
          onEnter={onEnter}
          trailing={
            hasList && (
              <IconButton tabIndex={-1} label={lang("UI_SOCIAL_AUTH_EMAIL_FROM_LIST")} size={34} color={t.muted} side="top" onClick={pickFromList} className="hover:bg-[var(--auth-list-hover)]" style={{ "--auth-list-hover": t.hover } as CSSProperties}>
                <List className="size-[calc(var(--u)*18)]" strokeWidth={2.2} />
              </IconButton>
            )
          }
        />
      ) : (
        <div className="flex flex-col gap-[calc(var(--u)*8)]">
          <span className={AUTH_LABEL} style={{ color: t.text }}>
            {lang("UI_SOCIAL_AUTH_EMAIL")}
          </span>
          <button
            type="button"
            onClick={() => setSheet(true)}
            disabled={addresses === null}
            aria-haspopup="dialog"
            className={cn(AUTH_BOX, "w-full cursor-pointer pr-[calc(var(--u)*14)] pl-[calc(var(--u)*16)] text-left outline-none focus-visible:[box-shadow:inset_0_0_0_calc(var(--u)*2)_var(--auth-ring)] active:scale-98 disabled:cursor-default")}
            style={authBoxStyle(t, !!shownError)}
          >
            <span className="min-w-0 flex-1 truncate text-[calc(var(--u)*16)]" style={{ color: value ? t.text : t.muted }}>
              {value || lang("UI_SOCIAL_AUTH_EMAIL_PICK")}
            </span>
            <ChevronDown className="size-[calc(var(--u)*18)] shrink-0" style={{ color: t.muted }} strokeWidth={2.3} />
          </button>
        </div>
      )}
      <AuthNotice error={shownError} hint={addresses !== null && !hasList ? lang("UI_SOCIAL_AUTH_EMAIL_NONE") : hint} />
      <EmailPickerSheet
        open={sheet}
        app={app}
        addresses={addresses ?? []}
        selected={value}
        onClose={() => setSheet(false)}
        onPick={(address) => {
          setSheet(false);
          onChange(address);
        }}
        onOther={() => {
          setSheet(false);
          setTyping(true);
          onChange("");
        }}
      />
    </div>
  );
}
