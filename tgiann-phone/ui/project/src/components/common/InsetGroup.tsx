import { Children, Fragment, type CSSProperties, type ReactNode } from "react";
import { u, type ListMetrics, type ListTheme } from "@/components/common/listTheme";
import { cn } from "@/lib/utils";

interface ListSectionProps {
  title: string;
  theme: ListTheme;
  metrics: ListMetrics;
  children: ReactNode;
  className?: string;
}

/** Muted caption over a card or any block. */
export function ListSection({ title, theme, metrics, children, className }: ListSectionProps) {
  const c = metrics.caption;
  return (
    <section className={cn("flex w-full flex-col", className)} style={{ gap: u(c.gap) }}>
      <h3
        className={cn("font-medium", c.uppercase && "uppercase")}
        style={{ color: theme.muted, fontSize: u(c.size), lineHeight: c.leading, letterSpacing: c.tracking, paddingInline: u(c.padX) }}
      >
        {title}
      </h3>
      {children}
    </section>
  );
}

interface InsetCardProps {
  theme: ListTheme;
  metrics: ListMetrics;
  children: ReactNode;
  /** Insert hairlines between children, starting after the icon column. Rows can draw their own instead. */
  dividers?: boolean;
  className?: string;
}

/** Rounded card holding list rows or custom content. */
export function InsetCard({ theme, metrics, children, dividers = false, className }: InsetCardProps) {
  const rows = dividers ? Children.toArray(children).filter(Boolean) : null;
  const inset = metrics.row.padX + metrics.icon.size + metrics.row.gap;
  return (
    <div
      className={cn("w-full px-[var(--card-px)]", metrics.card.clip && "overflow-hidden", className)}
      style={{ background: theme.card, borderRadius: u(metrics.card.radius), "--card-px": u(metrics.card.padX), boxShadow: metrics.card.shadow } as CSSProperties}
    >
      {rows
        ? rows.map((row, i) => (
            <Fragment key={i}>
              {i > 0 && <div aria-hidden className="h-px" style={{ marginLeft: u(inset), background: theme.divider }} />}
              {row}
            </Fragment>
          ))
        : children}
    </div>
  );
}

/** Caption + card with auto hairlines: the inset grouped list. */
export function InsetGroup({ caption, theme, metrics, children, className }: { caption: string; theme: ListTheme; metrics: ListMetrics; children: ReactNode; className?: string }) {
  return (
    <ListSection title={caption} theme={theme} metrics={metrics} className={className}>
      <InsetCard theme={theme} metrics={metrics} dividers>
        {children}
      </InsetCard>
    </ListSection>
  );
}
