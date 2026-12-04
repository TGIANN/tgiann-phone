import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { MAPS_ACCENT } from "@/components/apps/maps/mapsTheme";
import { useFindTheme } from "@/components/apps/maps/find/findTheme";

/** switch look (42 x 24u), transform-only knob. */
export function SwitchMark({ on }: { on: boolean }) {
  const t = useFindTheme();
  return (
    <span aria-hidden className="relative h-[calc(var(--u)*24)] w-[calc(var(--u)*42)] shrink-0 rounded-full transition-colors duration-200" style={{ background: on ? MAPS_ACCENT : t.chipHover }}>
      <span
        className="absolute top-[calc(var(--u)*2)] left-[calc(var(--u)*2)] size-[calc(var(--u)*20)] rounded-full bg-white shadow-[0_calc(var(--u)*1)_calc(var(--u)*3)_rgba(0,0,0,0.25)] transition-transform duration-200 ease-out"
        style={{ transform: on ? "translateX(calc(var(--u) * 18))" : "translateX(0)" }}
      />
    </span>
  );
}

interface SwitchRowProps {
  label: string;
  hint?: string;
  on: boolean;
  onToggle: (on: boolean) => void;
  leading?: ReactNode;
  disabled?: boolean;
  className?: string;
}

/** Whole row toggles (mouse-first): leading badge, label with an optional hint, switch on the right. */
export default function SwitchRow({ label, hint, on, onToggle, leading, disabled, className }: SwitchRowProps) {
  const t = useFindTheme();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      disabled={disabled}
      onClick={() => onToggle(!on)}
      className={cn(
        "flex w-full cursor-pointer items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*14)] px-[calc(var(--u)*12)] text-left outline-none transition duration-150 hover:bg-[var(--row-hover)] active:scale-98 disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent",
        className
      )}
      style={{ minHeight: "calc(var(--u) * 52)", "--row-hover": t.card } as CSSProperties}
    >
      {leading}
      <span className="flex min-w-0 flex-1 flex-col py-[calc(var(--u)*8)]">
        <span className="truncate text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-medium" style={{ color: t.text }}>
          {label}
        </span>
        {hint && (
          <span className="text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)]" style={{ color: t.muted }}>
            {hint}
          </span>
        )}
      </span>
      <SwitchMark on={on} />
    </button>
  );
}
