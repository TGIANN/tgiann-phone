import type { CSSProperties } from "react";
import { ChevronRight } from "lucide-react";
import type { SocialTrend } from "@/types/social";
import { useLang } from "@/hooks/useLang";
import { formatCount } from "@/lib/format";
import { useSocialTheme } from "@/components/social/socialTheme";
import { trendCountLabel } from "@/components/social/socialLabels";

interface TrendRowProps {
  trend: SocialTrend;
  onPress: () => void;
  /** 1-based position, shown muted above the tag. */
  rank?: number;
}

/** Trending hashtag: rank, #tag, post count; the whole row opens the tag. */
export default function TrendRow({ trend, onPress, rank }: TrendRowProps) {
  const t = useSocialTheme();
  const lang = useLang();
  return (
    <button
      type="button"
      onClick={onPress}
      className="flex w-full cursor-pointer items-center gap-[calc(var(--u)*12)] px-[calc(var(--u)*20)] py-[calc(var(--u)*12)] text-left transition-[color,background-color,opacity] duration-150 outline-none hover:bg-[var(--social-hover)] active:opacity-80"
      style={{ "--social-hover": t.hover } as CSSProperties}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*2)]">
        {rank !== undefined && (
          <span className="text-[calc(var(--u)*13)] leading-[calc(var(--u)*17)] tabular-nums" style={{ color: t.muted }}>
            {rank}
          </span>
        )}
        <span className="truncate text-[calc(var(--u)*17)] leading-[calc(var(--u)*22)] font-bold" style={{ color: t.text }}>
          #{trend.tag}
        </span>
        <span className="text-[calc(var(--u)*13)] leading-[calc(var(--u)*17)]" style={{ color: t.muted }}>
          {trendCountLabel(lang, trend.count, formatCount)}
        </span>
      </div>
      <ChevronRight className="size-[calc(var(--u)*18)] shrink-0" strokeWidth={2} style={{ color: t.muted }} />
    </button>
  );
}
