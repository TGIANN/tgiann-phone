import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import type { GarageTheme } from "@/components/apps/garage/garageTheme";

interface InfoRowProps {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  t: GarageTheme;
  /** Trailing control (route, copy). */
  action?: ReactNode;
  /** Hairline above the row. */
  divider?: boolean;
  /** Value colour, the text colour by default. */
  tone?: string;
}

/** Label on the left with its glyph, value right-aligned; rows inside one card are split by inset hairlines. */
export default function InfoRow({ icon: Icon, label, value, t, action, divider = true, tone }: InfoRowProps) {
  return (
    <div className="relative flex min-h-[calc(var(--u)*50)] items-center gap-[calc(var(--u)*12)] px-[calc(var(--u)*16)]">
      {divider && <span className="pointer-events-none absolute top-0 right-0 left-[calc(var(--u)*50)] h-px" style={{ background: t.divider }} />}
      <span className="flex size-[calc(var(--u)*24)] shrink-0 items-center justify-center" style={{ color: t.muted }}>
        <Icon className="size-[calc(var(--u)*18)]" strokeWidth={2} />
      </span>
      <span className="shrink-0 text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)]" style={{ color: t.muted }}>
        {label}
      </span>
      <span className="min-w-0 flex-1 truncate text-right text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-medium tabular-nums" style={{ color: tone ?? t.text }}>
        {value}
      </span>
      {action}
    </div>
  );
}
