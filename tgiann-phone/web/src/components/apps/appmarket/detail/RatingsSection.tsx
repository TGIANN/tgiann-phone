import { ArrowRight, PencilLine } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { formatCount } from "@/lib/format";
import { formatRating, useAppStats } from "@/components/apps/appmarket/appMarketData";
import { storeNav } from "@/components/apps/appmarket/appMarketNav";
import { STORE_BLUE, type StoreTheme } from "@/components/apps/appmarket/appMarketTheme";
import { StarRow } from "@/components/apps/appmarket/tiles/Stars";
import { useCanRate } from "@/components/apps/appmarket/useStoreActions";
import type { PhoneAppEntry } from "@/types/apps";

/** Average, star row, rating count and the write / edit review button. */
export default function RatingsSection({ app, t, link = true }: { app: PhoneAppEntry; t: StoreTheme; link?: boolean }) {
  const lang = useLang();
  const stats = useAppStats(app.id);
  const mine = useAppSelector((s) => s.apps.myReviews[app.id]);
  const canRate = useCanRate(app.id);

  return (
    <div className="flex flex-col gap-[calc(var(--u)*12)]">
      {link && (
        <button type="button" onClick={() => storeNav.push({ kind: "reviews", id: app.id })} className="flex cursor-pointer items-center justify-between transition duration-150 hover:opacity-75">
          <span className="text-[calc(var(--u)*16)] leading-[calc(var(--u)*22)] font-medium" style={{ color: t.text }}>
            {lang("UI_APPMARKET_RATINGS")}
          </span>
          <ArrowRight className="size-[calc(var(--u)*24)]" strokeWidth={1.6} style={{ color: t.text }} />
        </button>
      )}
      <div className="flex items-center gap-[calc(var(--u)*16)]">
        <span className="text-[calc(var(--u)*44)] leading-none font-semibold tabular-nums" style={{ color: t.text }}>
          {formatRating(stats.rating)}
        </span>
        <span className="flex flex-col gap-[calc(var(--u)*4)]">
          <StarRow value={stats.rating} size={16} color={t.muted} />
          <span className="text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ color: t.muted }}>
            {lang("UI_APPMARKET_REVIEW_COUNT", formatCount(stats.ratingCount))}
          </span>
        </span>
      </div>
      {canRate && (
        <button
          type="button"
          onClick={() => storeNav.reviewSheet(app.id)}
          className="flex h-[calc(var(--u)*38)] cursor-pointer items-center justify-center gap-[calc(var(--u)*8)] rounded-full border text-[calc(var(--u)*15)] font-medium transition duration-150 hover:opacity-80 active:scale-97"
          style={{ borderColor: t.border, color: STORE_BLUE }}
        >
          <PencilLine className="size-[calc(var(--u)*16)]" strokeWidth={2} />
          {lang(mine ? "UI_APPMARKET_EDIT_REVIEW" : "UI_APPMARKET_WRITE_REVIEW")}
        </button>
      )}
    </div>
  );
}
