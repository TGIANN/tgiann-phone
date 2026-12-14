import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { DL } from "@/components/deviceLock/deviceLockTheme";

interface DeviceButtonProps {
  tone: "accent" | "danger";
  onClick: () => void;
  children: ReactNode;
  busy?: boolean;
  disabled?: boolean;
}

const FILL = { accent: DL.accent, danger: DL.danger };

export default function DeviceButton({ tone, onClick, children, busy = false, disabled = false }: DeviceButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || busy}
      aria-busy={busy}
      className={cn(
        "relative flex h-[calc(var(--u)*52)] w-full cursor-pointer items-center justify-center rounded-full text-[calc(var(--u)*16)] leading-[calc(var(--u)*22)] font-semibold outline-none transition duration-150 hover:opacity-90 active:scale-97 disabled:cursor-default",
        disabled && !busy && "opacity-40 hover:opacity-40"
      )}
      style={{ background: FILL[tone], color: DL.text, "--dl-ring": "rgba(255,255,255,0.35)" } as CSSProperties}
    >
      <span className="transition-opacity duration-150" style={{ opacity: busy ? 0 : 1 }}>
        {children}
      </span>
      {busy && (
        <span
          className="absolute size-[calc(var(--u)*20)] animate-spin rounded-full border-[calc(var(--u)*2.5)]"
          style={{ borderColor: "rgba(255,255,255,0.3)", borderTopColor: DL.text }}
        />
      )}
    </button>
  );
}
