import type { ReactNode, RefObject } from "react";
import type { ClockTheme } from "@/components/apps/clock/clockTheme";

interface DialProps {
  t: ClockTheme;
  /** Diameter and band thickness in u. */
  size?: number;
  band?: number;
  /** Accent arc on the band; the caller moves it with setDialArc (no re-render per frame). */
  arcRef: RefObject<SVGCircleElement | null>;
  children: ReactNode;
}

/** Stopwatch / timer face: a thick outer band with the accent progress arc and a flat inner face holding the readout. */
export default function Dial({ t, size = 300, band = 20, arcRef, children }: DialProps) {
  const bandUnits = (band / size) * 100;
  const arcR = 50 - bandUnits / 2;
  const circumference = 2 * Math.PI * arcR;
  return (
    <div className="relative" style={{ width: `calc(var(--u) * ${size})`, height: `calc(var(--u) * ${size})` }}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" aria-hidden>
        <circle cx="50" cy="50" r="50" fill={t.dialBand} />
        <circle cx="50" cy="50" r={50 - bandUnits} fill={t.dialFace} />
        <circle
          ref={arcRef}
          cx="50"
          cy="50"
          r={arcR}
          data-c={circumference}
          fill="none"
          stroke={t.accent}
          strokeWidth={bandUnits * 0.35}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference}
          transform="rotate(-90 50 50)"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}
