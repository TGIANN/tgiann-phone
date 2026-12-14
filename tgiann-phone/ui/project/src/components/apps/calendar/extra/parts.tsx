import type { CSSProperties, ReactNode } from "react";
import { CircleAlert, LoaderCircle, type LucideIcon } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import EmptyState from "@/components/common/EmptyState";
import { useExtraTheme } from "@/components/apps/calendar/extra/extraTheme";

export function Toggle({ on, label, onChange }: { on: boolean; label: string; onChange: (on: boolean) => void }) {
  const t = useExtraTheme();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className="relative h-[calc(var(--u)*24)] w-[calc(var(--u)*42)] shrink-0 cursor-pointer rounded-full transition-colors duration-200"
      style={{ background: on ? t.accent : t.raised, "--cal-accent": t.accent } as CSSProperties}
    >
      <span
        className="absolute top-[calc(var(--u)*2)] left-[calc(var(--u)*2)] size-[calc(var(--u)*20)] rounded-full transition-transform duration-200 ease-out"
        style={{ background: "#ffffff", boxShadow: "0 calc(var(--u) * 1) calc(var(--u) * 3) rgba(0,0,0,0.25)", transform: on ? "translateX(calc(var(--u) * 18))" : "translateX(calc(var(--u) * 0))" }}
      />
    </button>
  );
}

export function Caption({ children, right }: { children: ReactNode; right?: ReactNode }) {
  const t = useExtraTheme();
  return (
    <div className="flex items-center justify-between px-[calc(var(--u)*4)] pb-[calc(var(--u)*8)]">
      <p className="text-[calc(var(--u)*13)] leading-none font-semibold tracking-[0.02em] uppercase" style={{ color: t.muted }}>
        {children}
      </p>
      {right}
    </div>
  );
}

export function PendingBadge() {
  const t = useExtraTheme();
  const lang = useLang();
  return (
    <span className="shrink-0 rounded-full px-[calc(var(--u)*8)] py-[calc(var(--u)*3)] text-[calc(var(--u)*11)] leading-none font-semibold" style={{ background: t.pendingSoft, color: t.pending }}>
      {lang("UI_CAL_PENDING_BADGE")}
    </span>
  );
}

export function Spinner({ className }: { className?: string }) {
  const t = useExtraTheme();
  return (
    <div className={cn("flex justify-center py-[calc(var(--u)*40)]", className)} style={{ color: t.faint }}>
      <LoaderCircle className="size-[calc(var(--u)*26)] animate-spin" strokeWidth={2} />
    </div>
  );
}

export function StateMessage({ icon, title, desc, onRetry }: { icon?: LucideIcon; title?: string; desc?: string; onRetry?: () => void }) {
  const t = useExtraTheme();
  const lang = useLang();
  return (
    <EmptyState
      icon={icon ?? CircleAlert}
      size="md"
      theme={{ chip: t.raised, text: t.text, muted: t.muted }}
      title={title}
      desc={desc}
      className="pt-[calc(var(--u)*60)]"
      action={
        onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-[calc(var(--u)*4)] h-[calc(var(--u)*36)] cursor-pointer rounded-full px-[calc(var(--u)*18)] text-[calc(var(--u)*14)] font-semibold transition-[opacity,transform,translate,scale,rotate] duration-150 hover:opacity-85 active:scale-96"
            style={{ background: t.accent, color: "#ffffff", "--cal-accent": t.accent } as CSSProperties}
          >
            {lang("UI_CAL_LOAD_RETRY")}
          </button>
        )
      }
    />
  );
}
