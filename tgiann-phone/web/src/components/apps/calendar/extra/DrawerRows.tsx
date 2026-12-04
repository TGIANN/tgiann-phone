import type { CSSProperties } from "react";
import { ChevronRight, type LucideIcon } from "lucide-react";
import type { CalendarCategory } from "@/types/calendar";
import { cn } from "@/lib/utils";
import CategoryIcon from "@/components/apps/calendar/CategoryIcon";
import { useExtraTheme } from "@/components/apps/calendar/extra/extraTheme";
import { Toggle } from "@/components/apps/calendar/extra/parts";

interface ToggleRowProps {
  label: string;
  sub?: string;
  category?: CalendarCategory;
  /** Swatch color when there is no category icon. */
  color?: string;
  on: boolean;
  /** Parent source switched off: the row still works but reads as inactive. */
  dim?: boolean;
  onChange: (on: boolean) => void;
}

export function DrawerToggleRow({ label, sub, category, color, on, dim, onChange }: ToggleRowProps) {
  const t = useExtraTheme();
  return (
    <div className={cn("flex h-[calc(var(--u)*48)] items-center gap-[calc(var(--u)*12)] px-[calc(var(--u)*4)] transition-opacity duration-150", dim && "opacity-50")}>
      {category ? <CategoryIcon category={category} size={30} /> : <span className="size-[calc(var(--u)*14)] shrink-0 rounded-full" style={{ background: color, margin: "0 calc(var(--u) * 8)" }} />}
      <span className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*2)]">
        <span className="truncate text-[calc(var(--u)*15)] leading-[calc(var(--u)*18)] font-medium" style={{ color: t.text }}>
          {label}
        </span>
        {sub && (
          <span className="truncate text-[calc(var(--u)*11)] leading-[calc(var(--u)*13)]" style={{ color: t.muted }}>
            {sub}
          </span>
        )}
      </span>
      <Toggle on={on} label={label} onChange={onChange} />
    </div>
  );
}

export function DrawerLink({ icon: Icon, label, badge, onPress }: { icon: LucideIcon; label: string; badge?: number; onPress: () => void }) {
  const t = useExtraTheme();
  return (
    <button
      type="button"
      onClick={onPress}
      className="flex h-[calc(var(--u)*48)] cursor-pointer items-center gap-[calc(var(--u)*14)] rounded-[calc(var(--u)*12)] px-[calc(var(--u)*12)] text-left text-[calc(var(--u)*16)] font-medium transition-[background-color,transform,translate,scale,rotate] duration-150 hover:bg-[var(--link-hover)] active:scale-98"
      style={{ color: t.text, "--link-hover": t.hover } as CSSProperties}
    >
      <Icon className="size-[calc(var(--u)*20)] shrink-0" strokeWidth={2} style={{ color: t.accent }} />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {badge !== undefined && badge > 0 && (
        <span className="flex h-[calc(var(--u)*20)] min-w-[calc(var(--u)*20)] items-center justify-center rounded-full px-[calc(var(--u)*6)] text-[calc(var(--u)*12)] font-bold tabular-nums" style={{ background: t.danger, color: "#ffffff" }}>
          {badge}
        </span>
      )}
      <ChevronRight className="size-[calc(var(--u)*16)] shrink-0" strokeWidth={2.2} style={{ color: t.faint }} />
    </button>
  );
}
