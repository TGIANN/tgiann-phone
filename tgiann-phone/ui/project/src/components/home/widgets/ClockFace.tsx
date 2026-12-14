import type { Ref } from "react";

interface ClockFaceProps {
  city: string;
  ring: string;
  hourRef: Ref<SVGGElement>;
  minuteRef: Ref<SVGGElement>;
  secondRef: Ref<SVGGElement>;
}

const FACE = "#ffffff";
const INK = "#000000";
const TICK = "#a1a1a6";
const SECOND = "#ff9500";
const NUMERALS = [
  { label: "12", x: 50, y: 17.5 },
  { label: "3", x: 83.5, y: 50 },
  { label: "6", x: 50, y: 83 },
  { label: "9", x: 16.5, y: 50 },
];

const ticks = Array.from({ length: 60 }, (_, i) => i).filter((i) => i % 15 !== 0);

/** analog face in a 100x100 box; the widget rotates the hand groups. */
export default function ClockFace({ city, ring, hourRef, minuteRef, secondRef }: ClockFaceProps) {
  return (
    <svg viewBox="0 0 100 100" className="size-[calc(var(--u)*142)]">
      <circle cx="50" cy="50" r="49.5" fill="currentColor" stroke={ring} strokeWidth="0.6" style={{ color: FACE }} />
      <g stroke="currentColor" strokeLinecap="round" style={{ color: TICK }}>
        {ticks.map((i) => {
          const hour = i % 5 === 0;
          return <line key={i} x1="50" y1="3.5" x2="50" y2={hour ? 9 : 6} strokeWidth={hour ? 1.4 : 0.5} transform={`rotate(${i * 6} 50 50)`} style={hour ? { color: INK } : undefined} />;
        })}
      </g>
      <g fill="currentColor" textAnchor="middle" dominantBaseline="central" fontSize="13" fontWeight="600" style={{ color: INK }}>
        {NUMERALS.map((n) => (
          <text key={n.label} x={n.x} y={n.y}>
            {n.label}
          </text>
        ))}
      </g>
      <text x="50" y="31" fill="currentColor" textAnchor="middle" dominantBaseline="central" fontSize="7" fontWeight="600" style={{ color: TICK }}>
        {city}
      </text>
      <g stroke="currentColor" strokeLinecap="round" style={{ color: INK }}>
        <g ref={hourRef}>
          <line x1="50" y1="50" x2="50" y2="44" strokeWidth="1.3" />
          <line x1="50" y1="44" x2="50" y2="26" strokeWidth="3.6" />
        </g>
        <g ref={minuteRef}>
          <line x1="50" y1="50" x2="50" y2="44" strokeWidth="1.3" />
          <line x1="50" y1="44" x2="50" y2="12" strokeWidth="3" />
        </g>
      </g>
      <circle cx="50" cy="50" r="2.6" fill="currentColor" style={{ color: INK }} />
      <g ref={secondRef} fill="currentColor" stroke="currentColor" style={{ color: SECOND }}>
        <line x1="50" y1="58" x2="50" y2="9" strokeWidth="0.9" strokeLinecap="round" />
        <circle cx="50" cy="50" r="1.7" stroke="none" />
      </g>
      <circle cx="50" cy="50" r="0.7" fill="currentColor" style={{ color: FACE }} />
    </svg>
  );
}
