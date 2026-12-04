import { MessageSquareText } from "lucide-react";
import { selectAppEntry } from "@/store/appsSelectors";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import VirtualList from "@/components/VirtualList";
import type { StoreTheme } from "@/components/apps/appmarket/appMarketTheme";
import PushedScreen from "@/components/apps/appmarket/screens/PushedScreen";
import StoreEmpty from "@/components/apps/appmarket/tiles/StoreEmpty";
import RatingsSection from "@/components/apps/appmarket/detail/RatingsSection";
import ReviewCard from "@/components/apps/appmarket/detail/ReviewCard";
import { useReviews } from "@/components/apps/appmarket/detail/useReviews";
import type { AppReview } from "@/types/apps";

type Row = { kind: "summary" } | { kind: "review"; review: AppReview; key: string } | { kind: "empty" };

/** Every review of an app, newest first, paged as the list scrolls. */
export default function ReviewsScreen({ id, t, bottomInset }: { id: string; t: StoreTheme; bottomInset: number }) {
  const lang = useLang();
  const app = useAppSelector(selectAppEntry(id));
  const { reviews, hasMore, loading, loaded, loadMore } = useReviews(id, false);
  if (!app) return <PushedScreen t={t}>{null}</PushedScreen>;

  const rows: Row[] = [{ kind: "summary" }, ...reviews.map((review, i) => ({ kind: "review" as const, review, key: `${review.time}-${review.name}-${i}` }))];
  if (loaded && !reviews.length) rows.push({ kind: "empty" });

  return (
    <PushedScreen t={t} title={lang("UI_APPMARKET_RATINGS")}>
      <VirtualList
        items={rows}
        estimateSize={110}
        gap={12}
        paddingStart={8}
        paddingEnd={bottomInset}
        getItemKey={(row) => (row.kind === "review" ? row.key : row.kind)}
        onLoadMore={loadMore}
        hasMore={hasMore}
        loading={loading}
        className="absolute inset-0 px-[calc(var(--u)*16)]"
        renderItem={(row) =>
          row.kind === "summary" ? (
            <div className="pb-[calc(var(--u)*8)]">
              <RatingsSection app={app} t={t} link={false} />
            </div>
          ) : row.kind === "review" ? (
            <ReviewCard review={row.review} t={t} />
          ) : (
            <StoreEmpty t={t} icon={MessageSquareText} title={lang("UI_APPMARKET_NO_REVIEWS")} desc={lang("UI_APPMARKET_NO_REVIEWS_HINT")} />
          )
        }
      />
    </PushedScreen>
  );
}
