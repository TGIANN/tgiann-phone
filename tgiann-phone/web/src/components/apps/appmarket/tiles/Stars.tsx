import { Star } from "lucide-react";
import { STAR } from "@/components/apps/appmarket/appMarketTheme";
import { formatRating } from "@/components/apps/appmarket/appMarketData";
import { cn } from "@/lib/utils";

export function StarGlyph({ size = 16, filled = true, color, className }: { size?: number; filled?: boolean; color?: string; className?: string }) {
  const c = filled ? STAR : (color ?? "rgba(128,128,128,0.45)");
  return <Star className={cn("shrink-0", className)} style={{ width: `calc(var(--u) * ${size})`, height: `calc(var(--u) * ${size})`, color: c }} fill={filled ? STAR : "none"} strokeWidth={filled ? 0 : 1.8} />;
}

/** Row of five stars, filled up to `value` (rounded to the nearest half down to whole stars). */
export function StarRow({ value, size = 14, color }: { value: number; size?: number; color?: string }) {
  const full = Math.round(value);
  return (
    <span className="flex items-center gap-[calc(var(--u)*2)]">
      {[1, 2, 3, 4, 5].map((n) => (
        <StarGlyph key={n} size={size} filled={n <= full} color={color} />
      ))}
    </span>
  );
}

/** "4.5 ★" as plain text (featured card) or in a filled pill (list rows). */
export function RatingBadge({ rating, text, muted, chip }: { rating: number; text: string; muted: string; chip?: string }) {
  return (
    <span className={cn("flex items-center gap-[calc(var(--u)*4)]", chip && "rounded-full px-[calc(var(--u)*10)] py-[calc(var(--u)*4)]")} style={{ background: chip }}>
      <span className="text-[calc(var(--u)*12)] leading-[calc(var(--u)*14)] tabular-nums" style={{ color: chip ? text : muted }}>
        {formatRating(rating)}
      </span>
      <StarGlyph size={16} />
    </span>
  );
}
