import type { ReactNode } from "react";

/** One-cell round widget: a small top line over a big value. */
export function CircleShell({ top, value }: { top: ReactNode; value: ReactNode }) {
  return (
    <div className="flex size-full flex-col items-center justify-center">
      <span className="flex h-[calc(var(--u)*17)] items-center justify-center text-[calc(var(--u)*12)] leading-none font-bold">{top}</span>
      <span className="max-w-[calc(var(--u)*60)] truncate text-[calc(var(--u)*22)] leading-[calc(var(--u)*26)] font-semibold tracking-[-0.02em] tabular-nums">{value}</span>
    </div>
  );
}

/** Two-cell widget without a backing: a bold titled line and two text lines. */
export function RectShell({ icon, title, value, sub }: { icon: ReactNode; title: ReactNode; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className="flex size-full min-w-0 flex-col justify-center px-[calc(var(--u)*2)] [text-shadow:0_calc(var(--u)*1)_calc(var(--u)*6)_rgba(0,0,0,0.18)]">
      <span className="flex min-w-0 items-center gap-[calc(var(--u)*5)] text-[calc(var(--u)*15)] leading-[calc(var(--u)*19)] font-bold">
        <span className="flex shrink-0 items-center">{icon}</span>
        <span className="truncate">{title}</span>
      </span>
      <span className="truncate text-[calc(var(--u)*15)] leading-[calc(var(--u)*19)] font-semibold tabular-nums">{value}</span>
      {sub && <span className="truncate text-[calc(var(--u)*15)] leading-[calc(var(--u)*19)] font-medium opacity-80">{sub}</span>}
    </div>
  );
}

/** Beside the date: a glyph and a few words at the date's size. */
export function InlineShell({ icon, text }: { icon: ReactNode; text: ReactNode }) {
  return (
    <span className="flex max-w-[calc(var(--u)*190)] min-w-0 items-center gap-[calc(var(--u)*5)]">
      <span className="flex shrink-0 items-center">{icon}</span>
      <span className="truncate tabular-nums">{text}</span>
    </span>
  );
}
