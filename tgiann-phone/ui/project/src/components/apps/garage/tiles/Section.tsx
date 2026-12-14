import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { GarageTheme } from "@/components/apps/garage/garageTheme";

interface SectionProps {
  title?: string;
  /** Right side of the caption row (range hint, count). */
  aside?: ReactNode;
  t: GarageTheme;
  children: ReactNode;
  className?: string;
  /** Card padding in u; 0 for row lists that pad themselves. */
  pad?: number;
}

/** Inset grouped section: small caption above a rounded card. */
export default function Section({ title, aside, t, children, className, pad = 16 }: SectionProps) {
  return (
    <section className={cn("px-[calc(var(--u)*16)]", className)}>
      {(title || aside) && (
        <div className="mb-[calc(var(--u)*8)] flex items-end justify-between gap-[calc(var(--u)*8)] px-[calc(var(--u)*6)]">
          {title && (
            <h3 className="text-[calc(var(--u)*13)] leading-[calc(var(--u)*16)] font-semibold tracking-[0.02em] uppercase" style={{ color: t.muted }}>
              {title}
            </h3>
          )}
          {aside}
        </div>
      )}
      <div className="overflow-hidden rounded-[calc(var(--u)*22)]" style={{ background: t.card, border: `1px solid ${t.cardBorder}`, boxShadow: t.dark ? undefined : t.cardShadow, padding: `calc(var(--u) * ${pad})` }}>
        {children}
      </div>
    </section>
  );
}
