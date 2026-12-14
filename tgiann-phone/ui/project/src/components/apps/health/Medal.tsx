import { useId } from "react";
import { FaIcon } from "@/components/ui/FaIcon";
import type { AwardDef, MedalShape } from "@/components/apps/health/healthAwards";

const SHAPES: Record<MedalShape, string> = {
  circle: "M50 4a46 46 0 1 1 0 92a46 46 0 1 1 0-92z",
  hexagon: "M50 3L91 26.5V73.5L50 97L9 73.5V26.5Z",
  shield: "M50 3L89 15V47C89 72 71 89 50 97C29 89 11 72 11 47V15Z",
  octagon: "M31 3H69L97 31V69L69 97H31L3 69V31Z",
};

const LOCKED = { from: "#8e8e93", to: "#48484a" };

/** Award medal: the shape in a metallic gradient with a bevel ring, a gloss and its glyph / number; unearned ones are
 *  a flat grey ghost. `size` in u. */
export default function Medal({ award, earned, size }: { award: AwardDef; earned: boolean; size: number }) {
  const id = useId().replace(/:/g, "");
  const from = earned ? award.from : LOCKED.from;
  const to = earned ? award.to : LOCKED.to;
  const path = SHAPES[award.shape];
  const u = (n: number) => `calc(var(--u) * ${n})`;

  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: u(size), height: u(size), opacity: earned ? 1 : 0.45 }}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full text-white">
        <defs>
          <linearGradient id={`${id}f`} x1="0" y1="0" x2="0.35" y2="1">
            <stop offset="0" stopColor={from} />
            <stop offset="1" stopColor={to} />
          </linearGradient>
          <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="currentColor" stopOpacity={earned ? 0.55 : 0.2} />
            <stop offset="0.55" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={path} fill={`url(#${id}f)`} />
        <path d={path} fill="none" stroke="currentColor" strokeOpacity={0.35} strokeWidth={3} transform="translate(50 50) scale(0.84) translate(-50 -50)" />
        <path d={path} fill={`url(#${id}g)`} transform="translate(50 50) scale(0.84) translate(-50 -50)" />
      </svg>
      <span className="relative flex flex-col items-center leading-none text-white [text-shadow:0_calc(var(--u)*1)_calc(var(--u)*3)_rgba(0,0,0,0.3)]" style={{ fontSize: u(size * 0.15) }}>
        {award.icon && <FaIcon icon={award.icon} className={award.text ? "size-[1.6em]" : "size-[2.4em]"} />}
        {award.text && <span className="font-black tracking-[-0.03em]" style={{ fontSize: u(size * (award.text.length > 3 ? 0.19 : 0.26)), marginTop: award.icon ? u(size * 0.03) : 0 }}>{award.text}</span>}
      </span>
    </span>
  );
}
