import type { CSSProperties, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import Tooltip from "@/components/Tooltip";
import { cn } from "@/lib/utils";
import { useFindTheme } from "@/components/apps/maps/find/findTheme";

interface PillButtonProps {
  children: ReactNode;
  onClick: () => void;
  icon?: LucideIcon;
  variant?: "primary" | "secondary" | "danger";
  disabled?: boolean;
  className?: string;
}

/** Full-width pill: Figma "Set Route" blue for the main action, chip fill for the rest. */
export function PillButton({ children, onClick, icon: Icon, variant = "primary", disabled, className }: PillButtonProps) {
  const t = useFindTheme();
  const style: CSSProperties =
    variant === "primary" ? { background: t.accent, color: "#ffffff" } : { background: t.chip, color: variant === "danger" ? t.danger : t.text };
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex h-[calc(var(--u)*46)] w-full cursor-pointer items-center justify-center gap-[calc(var(--u)*8)] rounded-full text-[calc(var(--u)*15)] font-semibold outline-none transition duration-150 hover:brightness-110 active:scale-97 disabled:cursor-default disabled:opacity-40 disabled:hover:brightness-100",
        className
      )}
      style={style}
    >
      {Icon && <Icon className="w-[calc(var(--u)*17)]" strokeWidth={2.2} />}
      {children}
    </button>
  );
}

interface ActionTileProps {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  /** Why it is disabled (tooltip). */
  hint?: string;
  tone?: "accent" | "danger" | "neutral";
}

/** Square action with a glyph over its label (Directions, Call, Message, Play Sound). */
export function ActionTile({ icon: Icon, label, onClick, disabled, hint, tone = "accent" }: ActionTileProps) {
  const t = useFindTheme();
  const color = tone === "danger" ? t.danger : tone === "neutral" ? t.text : t.accent;
  const tile = (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="flex h-[calc(var(--u)*62)] w-full cursor-pointer flex-col items-center justify-center gap-[calc(var(--u)*5)] rounded-[calc(var(--u)*16)] outline-none transition duration-150 hover:brightness-110 active:scale-96 disabled:cursor-default disabled:opacity-40 disabled:hover:brightness-100"
      style={{ background: t.card, color }}
    >
      <Icon className="w-[calc(var(--u)*20)]" strokeWidth={2.1} />
      <span className="max-w-full truncate px-[calc(var(--u)*4)] text-[calc(var(--u)*12)] font-semibold">{label}</span>
    </button>
  );
  return disabled && hint ? (
    <Tooltip label={hint} className="flex min-w-0 flex-1">
      {tile}
    </Tooltip>
  ) : (
    <div className="flex min-w-0 flex-1">{tile}</div>
  );
}

interface TextRowProps {
  label: string;
  onClick: () => void;
  icon?: LucideIcon;
  danger?: boolean;
  trailing?: ReactNode;
}

/** Plain inset-card row with an action label (Stop Sharing, Lost Mode...). */
export function TextRow({ label, onClick, icon: Icon, danger, trailing }: TextRowProps) {
  const t = useFindTheme();
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-[calc(var(--u)*48)] w-full cursor-pointer items-center gap-[calc(var(--u)*10)] px-[calc(var(--u)*14)] text-left text-[calc(var(--u)*15)] font-medium outline-none transition duration-150 hover:bg-[var(--row-hover)] active:opacity-60"
      style={{ color: danger ? t.danger : t.accent, "--row-hover": t.divider } as CSSProperties}
    >
      {Icon && <Icon className="w-[calc(var(--u)*18)] shrink-0" strokeWidth={2.1} />}
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {trailing}
    </button>
  );
}
