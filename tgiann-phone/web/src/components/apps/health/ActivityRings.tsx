import { useEffect, useState } from "react";
import { RING } from "@/components/apps/health/healthMetrics";

interface RingValue {
  /** 0 = empty, 1 = goal met, above 1 keeps winding round. */
  progress: number;
  color: string;
}

function Ring({ r, width, value, center }: { r: number; width: number; value: RingValue; center: number }) {
  const length = 2 * Math.PI * r;
  const lap = Math.min(1, value.progress);
  const extra = Math.max(0, Math.min(1, value.progress - 1));
  const arc = (share: number) => ({ strokeDasharray: `${share * length} ${length}`, transition: "stroke-dasharray 900ms cubic-bezier(0.25, 1, 0.5, 1)" });
  return (
    <g transform={`rotate(-90 ${center} ${center})`}>
      <circle cx={center} cy={center} r={r} fill="none" stroke={value.color} strokeOpacity={0.22} strokeWidth={width} />
      {/* Never a zero-length dash: old CEF draws those as a stray arc */}
      <circle cx={center} cy={center} r={r} fill="none" stroke={value.color} strokeWidth={width} strokeLinecap="round" strokeOpacity={lap > 0.01 ? 1 : 0} style={arc(Math.max(0.01, lap))} />
      {extra > 0 && <circle cx={center} cy={center} r={r} fill="none" stroke={value.color} strokeWidth={width} strokeLinecap="round" style={arc(extra)} />}
    </g>
  );
}

/** Move, Exercise and Stand rings, outside in. `size` and `width` in u. */
export default function ActivityRings({ move, exercise, stand, size, width }: { move: number; exercise: number; stand: number; size: number; width: number }) {
  // Rings wind up from empty once they are on screen
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  const view = 100;
  const w = (width / size) * view;
  const gap = w * 0.12;
  const center = view / 2;
  const rings: RingValue[] = [
    { progress: shown ? move : 0, color: RING.move },
    { progress: shown ? exercise : 0, color: RING.exercise },
    { progress: shown ? stand : 0, color: RING.stand },
  ];
  return (
    <svg viewBox={`0 0 ${view} ${view}`} style={{ width: `calc(var(--u) * ${size})`, height: `calc(var(--u) * ${size})` }}>
      {rings.map((value, i) => (
        <Ring key={value.color} r={center - w / 2 - i * (w + gap)} width={w} value={value} center={center} />
      ))}
    </svg>
  );
}
