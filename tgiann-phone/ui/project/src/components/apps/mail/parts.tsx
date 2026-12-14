import type { CSSProperties, ReactNode } from "react";
import { CircleAlert, LoaderCircle, type LucideIcon } from "lucide-react";
import Tooltip from "@/components/Tooltip";
import EmptyState from "@/components/common/EmptyState";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import { useMailTheme } from "@/components/apps/mail/mailTheme";

interface RoundButtonProps {
  icon: LucideIcon;
  /** Tooltip + accessible name. */
  label: string;
  onPress: () => void;
  size?: number;
  /** Accent glyph (compose). */
  accent?: boolean;
  disabled?: boolean;
  side?: "top" | "bottom" | "left" | "right";
}

/** Round header / toolbar control, calendar header recipe. */
export function RoundButton({ icon: Icon, label, onPress, size = 44, accent = false, disabled = false, side = "bottom" }: RoundButtonProps) {
  const t = useMailTheme();
  return (
    <Tooltip label={label} side={side} className="inline-flex shrink-0">
      <button
        type="button"
        aria-label={label}
        onClick={onPress}
        disabled={disabled}
        className="flex cursor-pointer items-center justify-center rounded-full outline-none transition duration-150 hover:opacity-80 active:scale-92 disabled:cursor-default disabled:opacity-40"
        style={{ width: `calc(var(--u) * ${size})`, height: `calc(var(--u) * ${size})`, background: t.button, boxShadow: t.buttonShadow, color: accent ? t.accent : t.buttonIcon, outlineColor: t.accent }}
      >
        <Icon strokeWidth={1.8} className="size-[calc(var(--u)*22)]" />
      </button>
    </Tooltip>
  );
}

/** Icon-only toolbar button without its own fill (inside a toolbar pill). */
export function ToolButton({ icon: Icon, label, onPress, danger = false, disabled = false }: { icon: LucideIcon; label: string; onPress: () => void; danger?: boolean; disabled?: boolean }) {
  const t = useMailTheme();
  return (
    <Tooltip label={label} side="top" className="inline-flex shrink-0">
      <button
        type="button"
        aria-label={label}
        onClick={onPress}
        disabled={disabled}
        className="flex size-[calc(var(--u)*44)] cursor-pointer items-center justify-center rounded-full outline-none transition duration-150 hover:bg-[var(--mail-hover)] active:scale-90 disabled:cursor-default disabled:opacity-40"
        style={{ color: danger ? t.danger : t.accent, "--mail-hover": t.hover } as CSSProperties}
      >
        <Icon strokeWidth={1.9} className="size-[calc(var(--u)*22)]" />
      </button>
    </Tooltip>
  );
}

export function Spinner({ className, size = 26 }: { className?: string; size?: number }) {
  const t = useMailTheme();
  return (
    <div className={cn("flex justify-center", className)} style={{ color: t.faint }}>
      <LoaderCircle className="animate-spin" style={{ width: `calc(var(--u) * ${size})`, height: `calc(var(--u) * ${size})` }} strokeWidth={2} />
    </div>
  );
}

export function StateMessage({ icon, title, desc, onRetry, className }: { icon?: LucideIcon; title?: string; desc?: string; onRetry?: () => void; className?: string }) {
  const t = useMailTheme();
  const lang = useLang();
  return (
    <EmptyState
      icon={icon ?? CircleAlert}
      size="md"
      theme={{ chip: t.field, text: t.text, muted: t.muted }}
      title={title}
      desc={desc}
      className={className ?? "pt-[calc(var(--u)*50)]"}
      action={onRetry && <PillButton label={lang("UI_MAIL_RETRY")} onPress={onRetry} className="mt-[calc(var(--u)*4)] h-[calc(var(--u)*36)] px-[calc(var(--u)*18)] text-[calc(var(--u)*14)]" />}
    />
  );
}

interface PillButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
  /** Tinted secondary pill instead of the accent fill. */
  soft?: boolean;
  icon?: ReactNode;
  className?: string;
}

/** Accent pill (Send, Create Account, script actions). */
export function PillButton({ label, onPress, disabled = false, busy = false, soft = false, icon, className }: PillButtonProps) {
  const t = useMailTheme();
  return (
    <button
      type="button"
      onClick={onPress}
      disabled={disabled || busy}
      aria-busy={busy}
      className={cn(
        "flex cursor-pointer items-center justify-center gap-[calc(var(--u)*8)] rounded-full font-semibold outline-none transition duration-150 hover:opacity-90 active:scale-97 disabled:cursor-default disabled:opacity-50",
        className
      )}
      style={{ background: soft ? t.field : t.accent, color: soft ? t.accent : "#ffffff", outlineColor: t.accent }}
    >
      {busy ? <LoaderCircle className="size-[calc(var(--u)*16)] animate-spin" strokeWidth={2.4} /> : icon}
      <span className="truncate">{label}</span>
    </button>
  );
}
