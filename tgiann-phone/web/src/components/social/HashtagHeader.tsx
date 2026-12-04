import { Hash } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { useSocialTheme } from "@/components/social/socialTheme";
import { formatCount } from "@/lib/format";
import { trendCountLabel } from "@/components/social/socialLabels";

interface HashtagHeaderProps {
  /** Without `#`. */
  tag: string;
  /** Live posts with the tag; hidden while unknown. */
  count?: number;
}

/** Top of a hashtag feed: tag glyph, #tag, post count, divider. */
export default function HashtagHeader({ tag, count }: HashtagHeaderProps) {
  const t = useSocialTheme();
  const lang = useLang();
  return (
    <div className="flex items-center gap-[calc(var(--u)*14)] px-[calc(var(--u)*20)] pt-[calc(var(--u)*8)] pb-[calc(var(--u)*16)]" style={{ borderBottom: `1px solid ${t.divider}` }}>
      <span className="flex size-[calc(var(--u)*52)] shrink-0 items-center justify-center rounded-full" style={{ background: t.chip, color: t.accent }}>
        <Hash className="size-[calc(var(--u)*26)]" strokeWidth={2.2} />
      </span>
      <div className="flex min-w-0 flex-col">
        <span className="truncate text-[calc(var(--u)*22)] leading-[calc(var(--u)*28)] font-bold" style={{ color: t.text }}>
          #{tag}
        </span>
        {count !== undefined && (
          <span className="text-[calc(var(--u)*14)] leading-[calc(var(--u)*19)]" style={{ color: t.muted }}>
            {trendCountLabel(lang, count, formatCount)}
          </span>
        )}
      </div>
    </div>
  );
}
