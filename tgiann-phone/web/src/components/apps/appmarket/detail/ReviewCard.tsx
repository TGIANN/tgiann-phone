import { memo } from "react";
import { useLang } from "@/hooks/useLang";
import { relativeTime } from "@/lib/format";
import Avatar from "@/components/Avatar";
import type { StoreTheme } from "@/components/apps/appmarket/appMarketTheme";
import { StarRow } from "@/components/apps/appmarket/tiles/Stars";
import type { AppReview } from "@/types/apps";

/** One review: avatar, name, stars, age and the optional text. */
function ReviewCard({ review, t }: { review: AppReview; t: StoreTheme }) {
  const lang = useLang();
  return (
    <div className="flex flex-col gap-[calc(var(--u)*8)] rounded-[calc(var(--u)*16)] p-[calc(var(--u)*14)]" style={{ background: t.card }}>
      <div className="flex items-center gap-[calc(var(--u)*10)]">
        <Avatar src={review.avatarUrl} name={review.name} initialSize={14} className="size-[calc(var(--u)*32)] shrink-0" />
        <div className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*2)]">
          <span className="truncate text-[calc(var(--u)*14)] leading-[calc(var(--u)*18)] font-medium" style={{ color: t.text }}>
            {review.mine ? lang("UI_APPMARKET_REVIEW_YOU") : review.name}
          </span>
          <StarRow value={review.stars} size={12} color={t.muted} />
        </div>
        <span className="shrink-0 text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)] tabular-nums" style={{ color: t.muted }}>
          {relativeTime(review.time, lang("UI_APPMARKET_NOW"))}
        </span>
      </div>
      {review.text && (
        <p className="text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] break-words" style={{ color: t.text }}>
          {review.text}
        </p>
      )}
    </div>
  );
}

export default memo(ReviewCard);
