import type { ReactNode } from "react";

const C = 36;
const R = 29;
/** Open gauge: 270 degrees with the gap at the bottom. */
const START = 135;
const SWEEP = 270;

const point = (deg: number, r = R) => {
  const rad = (deg * Math.PI) / 180;
  return { x: C + r * Math.cos(rad), y: C + r * Math.sin(rad) };
};

function arc(from: number, to: number) {
  const a = point(from);
  const b = point(to);
  return `M ${a.x} ${a.y} A ${R} ${R} 0 ${to - from > 180 ? 1 : 0} 1 ${b.x} ${b.y}`;
}

/** gauge (accessory circular): a 270 degree track, a marker at `value` (0..1), the reading in the middle and
 *  the two ends labelled under it. */
export function GaugeDial({ value, center, low, high }: { value: number; center: ReactNode; low: ReactNode; high: ReactNode }) {
  const at = point(START + SWEEP * Math.min(1, Math.max(0, value)));
  return (
    <div className="relative size-full">
      <svg viewBox="0 0 72 72" className="absolute inset-0 size-full">
        <path d={arc(START, START + SWEEP)} fill="none" stroke="currentColor" strokeOpacity={0.35} strokeWidth={5} strokeLinecap="round" />
        <circle cx={at.x} cy={at.y} r={4.2} fill="currentColor" stroke="currentColor" strokeOpacity={0.35} strokeWidth={1.4} />
      </svg>
      <span className="absolute inset-x-0 top-[calc(var(--u)*22)] text-center text-[calc(var(--u)*21)] leading-[calc(var(--u)*24)] font-semibold tracking-[-0.02em] tabular-nums">{center}</span>
      <span className="absolute bottom-[calc(var(--u)*5)] left-[calc(var(--u)*14)] text-[calc(var(--u)*9)] leading-none font-bold opacity-80 tabular-nums">{low}</span>
      <span className="absolute right-[calc(var(--u)*14)] bottom-[calc(var(--u)*5)] text-[calc(var(--u)*9)] leading-none font-bold opacity-80 tabular-nums">{high}</span>
    </div>
  );
}

/** Analog clock face (World Clock circular): twelve ticks, two hands and a short label at the top. */
export function AnalogDial({ hour, minute, label }: { hour: number; minute: number; label: string }) {
  const hourDeg = ((hour % 12) + minute / 60) * 30 - 90;
  const minuteDeg = minute * 6 - 90;
  const hand = (deg: number, len: number) => point(deg, len);
  const h = hand(hourDeg, 15);
  const m = hand(minuteDeg, 23);
  return (
    <svg viewBox="0 0 72 72" className="size-full">
      {Array.from({ length: 12 }, (_, i) => {
        const a = point(i * 30 - 90, 31);
        const b = point(i * 30 - 90, i % 3 === 0 ? 26 : 28);
        return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="currentColor" strokeOpacity={i % 3 === 0 ? 0.9 : 0.45} strokeWidth={i % 3 === 0 ? 2 : 1.4} strokeLinecap="round" />;
      })}
      <text x={C} y={27} textAnchor="middle" fontSize={9} fontWeight={700} fill="currentColor" fillOpacity={0.85}>
        {label}
      </text>
      <line x1={C} y1={C} x2={h.x} y2={h.y} stroke="currentColor" strokeWidth={3.2} strokeLinecap="round" />
      <line x1={C} y1={C} x2={m.x} y2={m.y} stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" />
      <circle cx={C} cy={C} r={2.6} fill="currentColor" />
    </svg>
  );
}
