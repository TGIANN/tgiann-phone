import type { CSSProperties } from "react";
import { Loader2, type LucideIcon } from "lucide-react";
import Tooltip from "@/components/Tooltip";
import { cn } from "@/lib/utils";
import type { GarageTheme } from "@/components/apps/garage/garageTheme";

interface RoundActionProps {
  icon: LucideIcon;
  label: string;
  /** Tooltip text; the reason when the action cannot run. */
  hint: string;
  onPress: () => void;
  t: GarageTheme;
  /** Set when the action cannot run: dimmed, not clickable, the tooltip explains why. */
  disabled?: boolean;
  busy?: boolean;
  /** Glyph colour; the accent by default. */
  color?: string;
  /** Circle diameter in u. */
  size?: number;
}

/** Find style action: glyph in a circle with its name under it. Disabled actions stay hoverable so the reason can be read. */
export default function RoundAction({ icon: Icon, label, hint, onPress, t, disabled = false, busy = false, color, size = 54 }: RoundActionProps) {
  const fill = t.dark ? t.control : t.card;
  return (
    <Tooltip label={hint} className="flex min-w-0 flex-1 justify-center">
      <button
        type="button"
        aria-disabled={disabled || busy}
        aria-label={label}
        onClick={() => {
          if (!disabled && !busy) onPress();
        }}
        className={cn(
          "group flex min-w-0 flex-col items-center gap-[calc(var(--u)*7)] outline-none",
          disabled ? "cursor-default opacity-40" : "cursor-pointer active:[&>span:first-child]:scale-92"
        )}
      >
        <span
          className={cn(
            "flex items-center justify-center rounded-full transition-[transform,background-color,translate,scale,rotate] duration-150",
            !disabled && "group-hover:bg-[var(--hover)]"
          )}
          style={{ width: `calc(var(--u) * ${size})`, height: `calc(var(--u) * ${size})`, background: fill, color: color ?? t.accent, boxShadow: t.dark ? undefined : t.cardShadow, "--hover": t.controlHover, "--accent": t.accent } as CSSProperties}
        >
          {busy ? <Loader2 className="size-[calc(var(--u)*20)] animate-spin" strokeWidth={2.4} /> : <Icon className="size-[calc(var(--u)*21)]" strokeWidth={2.1} />}
        </span>
        <span className="max-w-full truncate text-[calc(var(--u)*12)] leading-[calc(var(--u)*15)] font-medium" style={{ color: t.text }}>
          {label}
        </span>
      </button>
    </Tooltip>
  );
}
