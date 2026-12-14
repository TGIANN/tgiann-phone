import { useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import { useDebouncedValue } from "@tanstack/react-pacer/debouncer";
import { useLang } from "@/hooks/useLang";
import { useSocial } from "@/components/social/SocialContext";
import { useSocialTheme } from "@/components/social/socialTheme";
import { cn } from "@/lib/utils";
import { AUTH_BOX, AUTH_INPUT, authBoxStyle } from "@/components/social/auth/authStyles";

export type HandleStatus = "idle" | "invalid" | "checking" | "available" | "taken";

const AVAILABLE = "#00ba7c";

interface HandleFieldProps {
  value: string;
  onChange: (value: string) => void;
  /** Fires on every status change; the caller enables its submit only on "available". */
  onStatus?: (status: HandleStatus) => void;
  /** The viewer's own handle counts as available. */
  currentHandle?: string;
  min?: number;
  max?: number;
  className?: string;
  placeholder?: string;
}

/** "@handle" input: keeps to a-z 0-9 _, checks availability against the server (debounced exact match). */
export default function HandleField({ value, onChange, onStatus, currentHandle, min = 3, max = 20, className, placeholder }: HandleFieldProps) {
  const t = useSocialTheme();
  const lang = useLang();
  const { api } = useSocial();
  const valid = value.length >= min && value.length <= max && /^[a-z0-9_]+$/.test(value);
  const [debounced] = useDebouncedValue(valid ? value : "", { wait: 300 });
  const [checked, setChecked] = useState<{ handle: string; taken: boolean } | null>(null);

  useEffect(() => {
    if (!debounced || debounced === currentHandle) return;
    let alive = true;
    api
      .searchProfiles(debounced)
      .then((res) => {
        if (alive && res?.ok) setChecked({ handle: debounced, taken: (res.items ?? []).some((p) => p.handle.toLowerCase() === debounced) });
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [debounced, currentHandle, api]);

  const status: HandleStatus = !value
    ? "idle"
    : !valid
      ? "invalid"
      : value === currentHandle
        ? "available"
        : checked?.handle === value
          ? checked.taken
            ? "taken"
            : "available"
          : "checking";

  useEffect(() => {
    onStatus?.(status);
  }, [status, onStatus]);

  const hint =
    status === "checking"
      ? { text: lang("UI_SOCIAL_HANDLE_CHECKING"), color: t.muted }
      : status === "available"
        ? { text: lang("UI_SOCIAL_HANDLE_AVAILABLE"), color: AVAILABLE }
        : status === "taken"
          ? { text: lang("UI_SOCIAL_HANDLE_TAKEN"), color: t.danger }
          : { text: lang("UI_SOCIAL_HANDLE_HINT"), color: status === "invalid" ? t.danger : t.muted };

  return (
    <div className={cn("flex flex-col gap-[calc(var(--u)*6)]", className)}>
      <label className={cn(AUTH_BOX, "px-[calc(var(--u)*16)]")} style={authBoxStyle(t, status === "invalid" || status === "taken")}>
        <span className="text-[calc(var(--u)*16)] font-medium" style={{ color: t.muted }}>
          @
        </span>
        <input
          value={value}
          maxLength={max}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))}
          onKeyDown={(e) => e.stopPropagation()}
          aria-label={lang("UI_SOCIAL_HANDLE")}
          aria-invalid={status === "invalid" || status === "taken"}
          className={cn(AUTH_INPUT, "-ml-[calc(var(--u)*2)]")}
          style={{ color: t.text }}
        />
        {status === "checking" && <span className="size-[calc(var(--u)*16)] shrink-0 animate-spin rounded-full border-[calc(var(--u)*2)]" style={{ borderColor: t.divider, borderTopColor: t.accent }} />}
        {status === "available" && <Check className="size-[calc(var(--u)*18)] shrink-0" strokeWidth={2.6} style={{ color: AVAILABLE }} />}
        {status === "taken" && <X className="size-[calc(var(--u)*18)] shrink-0" strokeWidth={2.6} style={{ color: t.danger }} />}
      </label>
      <p className="px-[calc(var(--u)*4)] text-[calc(var(--u)*13)] leading-[calc(var(--u)*17)] transition-colors duration-150" style={{ color: hint.color }}>
        {hint.text}
      </p>
    </div>
  );
}
