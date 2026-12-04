import type { CSSProperties, ReactNode } from "react";
import { useSocialTheme } from "@/components/social/socialTheme";
import { cn } from "@/lib/utils";

interface AuthButtonProps {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  busy?: boolean;
  /** "primary" = accent fill, "secondary" = outlined, "text" = accent label only. */
  variant?: "primary" | "secondary" | "text";
  icon?: ReactNode;
  className?: string;
}

/** Full-width pill of the sign-in screens. */
export default function AuthButton({ children, onClick, disabled = false, busy = false, variant = "primary", icon, className }: AuthButtonProps) {
  const t = useSocialTheme();
  const off = disabled && !busy;
  const style: CSSProperties =
    variant === "primary"
      ? off
        ? { background: t.input, color: t.muted }
        : { background: t.accent, color: "#ffffff" }
      : variant === "secondary"
        ? ({ borderColor: t.divider, color: t.text, "--auth-btn-hover": t.hover } as CSSProperties)
        : ({ color: t.accent, "--auth-btn-hover": t.hover } as CSSProperties);

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || busy}
      aria-busy={busy}
      className={cn(
        "flex w-full cursor-pointer items-center justify-center gap-[calc(var(--u)*8)] rounded-full font-bold transition duration-150 active:scale-97 disabled:cursor-default",
        variant !== "primary" && "disabled:opacity-50",
        variant === "text" ? "h-[calc(var(--u)*40)] text-[calc(var(--u)*15)] hover:bg-[var(--auth-btn-hover)]" : "h-[calc(var(--u)*48)] text-[calc(var(--u)*17)]",
        variant === "primary" && !off && "hover:opacity-90",
        variant === "secondary" && "border hover:bg-[var(--auth-btn-hover)]",
        className
      )}
      style={{ ...style, outlineColor: t.accent }}
    >
      {icon}
      {children}
    </button>
  );
}
