import type { ReactNode } from "react";

interface RingGaugeProps {
  /** 0-100 */
  value: number;
  /** Diameter in u. */
  size: number;
  /** Stroke in u. */
  stroke: number;
  color: string;
  track: string;
  children?: ReactNode;
}

/** Static progress ring, value drawn clockwise from 12 o'clock. */
export default function RingGauge({ value, size, stroke, color, track, children }: RingGaugeProps) {
  const r = 50 - (stroke / size) * 50;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));
  const width = (stroke / size) * 100;
  return (
    <span className="relative flex shrink-0 items-center justify-center" style={{ width: `calc(var(--u) * ${size})`, height: `calc(var(--u) * ${size})` }}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full -rotate-90" aria-hidden>
        <circle cx="50" cy="50" r={r} fill="none" stroke={track} strokeWidth={width} />
        {v > 0 && <circle cx="50" cy="50" r={r} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={`${(c * v) / 100} ${c}`} />}
      </svg>
      <span className="relative flex items-center justify-center" style={{ color }}>
        {children}
      </span>
    </span>
  );
}
