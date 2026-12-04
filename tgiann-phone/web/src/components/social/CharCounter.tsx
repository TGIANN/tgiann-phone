import { useSocialTheme } from "@/components/social/socialTheme";

const R = 9;
const C = 2 * Math.PI * R;
const WARN = "#ffad1f";

/** Circular length meter: accent, amber from 90%, red past the limit; remaining count shows near the end. */
export default function CharCounter({ count, limit }: { count: number; limit: number }) {
  const t = useSocialTheme();
  const ratio = limit > 0 ? count / limit : 0;
  const over = count > limit;
  const near = ratio >= 0.9;
  const color = over ? t.danger : near ? WARN : t.accent;
  if (count === 0) return null;
  return (
    <span className="flex items-center gap-[calc(var(--u)*6)]">
      {near && (
        <span className="text-[calc(var(--u)*13)] leading-none font-medium tabular-nums" style={{ color }}>
          {limit - count}
        </span>
      )}
      <svg viewBox="0 0 24 24" className="size-[calc(var(--u)*24)]" style={{ transform: "rotate(-90deg)" }} aria-hidden>
        <circle cx="12" cy="12" r={R} fill="none" strokeWidth="2.5" style={{ stroke: t.divider }} />
        <circle cx="12" cy="12" r={R} fill="none" strokeWidth="2.5" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - Math.min(1, ratio))} style={{ stroke: color, transition: "stroke-dashoffset 150ms ease-out, stroke 150ms" }} />
      </svg>
    </span>
  );
}
