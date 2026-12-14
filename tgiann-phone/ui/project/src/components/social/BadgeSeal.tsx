import type { CSSProperties } from "react";
import { Check, Crown, DollarSign, Star, type LucideIcon } from "lucide-react";
import type { SocialBadge } from "@/types/social";
import { BADGES } from "@/components/social/badges";

/** lucide BadgeCheck outline, the scalloped seal every badge shares. */
const SEAL =
  "M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z";

/** One simple glyph per badge; only single shapes read at 18u. Filled glyphs are solid, the rest thick strokes. */
const GLYPH: Record<
  SocialBadge,
  { icon: LucideIcon; fill?: boolean; box: number }
> = {
  verified: { icon: Check, box: 12 },
  premium: { icon: Crown, fill: true, box: 11.5 },
  business: { icon: DollarSign, box: 12.5 },
  government: { icon: Star, fill: true, box: 11.5 },
};

interface BadgeSealProps {
  badge: SocialBadge;
  /** CSS size of the seal (u or vh). */
  size: string;
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/** Scalloped seal filled with the badge colour, its glyph in white inside; one svg so the glyph scales with the seal. */
export default function BadgeSeal({
  badge,
  size,
  label,
  className,
  style,
}: BadgeSealProps) {
  const color = BADGES[badge].color;
  const { icon: Icon, fill, box } = GLYPH[badge];
  const offset = (24 - box) / 2;
  return (
    <span
      aria-label={label}
      role={label ? "img" : undefined}
      className={className}
      style={{
        display: "inline-flex",
        flexShrink: 0,
        width: size,
        height: size,
        ...style,
      }}
    >
      <svg
        viewBox="0 0 24 24"
        width="100%"
        height="100%"
        aria-hidden
        className="text-white"
      >
        <path
          d={SEAL}
          fill={color}
          stroke={color}
          strokeWidth={1.5}
          strokeLinejoin="round"
        />
        <Icon
          x={offset}
          y={offset}
          width={box}
          height={box}
          strokeWidth={fill ? 2 : 3.6}
          fill={fill ? "currentColor" : "none"}
        />
      </svg>
    </span>
  );
}
