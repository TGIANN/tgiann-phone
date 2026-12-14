import type { CSSProperties, ReactNode } from "react";
import { ChevronRight, type LucideIcon } from "lucide-react";
import { u, type ListMetrics, type ListTheme } from "@/components/common/listTheme";
import { cn } from "@/lib/utils";

export interface ListRowProps {
  theme: ListTheme;
  metrics: ListMetrics;
  icon?: LucideIcon;
  /** Chip fill and glyph colour behind the leading icon. */
  iconBg?: string;
  iconColor?: string;
  title: ReactNode;
  /** Muted line(s) under the title. */
  description?: ReactNode;
  /** Muted trailing text; `lead` sits before it (badge, dot). */
  value?: ReactNode;
  lead?: ReactNode;
  /** Replaces the chevron (switch, button, count). */
  trailing?: ReactNode;
  chevron?: boolean;
  toggle?: { on: boolean; onChange: (on: boolean) => void };
  onPress?: () => void;
  danger?: boolean;
  disabled?: boolean;
  /** Own hairline under the row, from the text column to the edge. */
  divider?: boolean;
}

/** Inset-list row: tinted icon chip, title + description, trailing value / chevron / custom node. */
export default function ListRow({ theme, metrics: m, icon: Icon, iconBg, iconColor, title, description, value, lead, trailing, chevron = true, toggle, onPress, danger = false, disabled = false, divider = false }: ListRowProps) {
  const interactive = Boolean(onPress || toggle);
  const hasDesc = description !== undefined && description !== null && description !== false;
  const hasValue = value !== undefined && value !== null && value !== false && value !== "";
  const r = m.row;
  const box: CSSProperties = hasDesc || !r.fixed ? { minHeight: u(hasDesc ? r.heightDesc : r.height), paddingBlock: u(r.padY) } : { height: u(r.height) };
  const hover = theme.hover !== undefined;
  return (
    <div className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={toggle ? () => toggle.onChange(!toggle.on) : onPress}
        className={cn(
          "flex w-full items-center text-left outline-none transition duration-150 disabled:opacity-50",
          interactive ? "cursor-pointer" : "cursor-default",
          interactive && (r.press === "scale" ? "active:scale-98" : "active:opacity-60"),
          hover && "hover:bg-[var(--row-hover)]"
        )}
        style={{ ...box, gap: u(r.gap), paddingInline: r.padX ? u(r.padX) : undefined, "--row-hover": theme.hover } as CSSProperties}
      >
        {Icon && (
          <span className="flex shrink-0 items-center justify-center rounded-full" style={{ width: u(m.icon.size), height: u(m.icon.size), background: iconBg, color: iconColor }}>
            <Icon style={{ width: u(m.icon.glyph), height: u(m.icon.glyph) }} strokeWidth={m.icon.stroke} />
          </span>
        )}
        <span className="flex min-w-0 flex-1 flex-col" style={{ gap: u(m.desc.gap) }}>
          <span className="truncate font-medium" style={{ color: danger ? theme.danger : theme.text, fontSize: u(m.title.size), lineHeight: m.title.leading }}>
            {title}
          </span>
          {hasDesc && (
            <span className={cn(m.desc.lines === 1 && "truncate", m.desc.lines === 2 && "line-clamp-2 break-words")} style={{ color: theme.muted, fontSize: u(m.desc.size), lineHeight: m.desc.leading }}>
              {description}
            </span>
          )}
        </span>
        {hasValue && (
          <span className={cn("flex min-w-0 items-center justify-end gap-[calc(var(--u)*6)] overflow-hidden", m.value.tabular && "tabular-nums")} style={{ color: theme.muted, fontSize: u(m.value.size), lineHeight: m.value.leading, maxWidth: m.value.max }}>
            {lead}
            <span className="truncate">{value}</span>
          </span>
        )}
        {trailing ?? (chevron && !toggle && <ChevronRight className="shrink-0" style={{ color: theme.muted, width: u(m.chevron), height: u(m.chevron) }} strokeWidth={2} />)}
      </button>
      {divider && <span className="pointer-events-none absolute right-0 bottom-0 h-px" style={{ background: theme.divider, left: u(r.padX + (Icon ? m.icon.size + r.gap : 0)) }} />}
    </div>
  );
}
