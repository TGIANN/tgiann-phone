import type { LucideProps } from "lucide-react";

const BARS = [
  { x: 5, top: 15 },
  { x: 12, top: 3 },
  { x: 19, top: 9 },
];

/** Lucide chart-no-axes-column drawn as filled rounded bars: the old CEF rasterizer leaks a stray diagonal hairline from stroked zero-width paths inside the transformed feed rows. */
export default function ViewsIcon({ className, strokeWidth = 2, style }: LucideProps) {
  const w = Number(strokeWidth);
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} style={style} aria-hidden>
      {BARS.map(({ x, top }) => (
        <rect key={x} x={x - w / 2} y={top - w / 2} width={w} height={21 - top + w} rx={w / 2} />
      ))}
    </svg>
  );
}
