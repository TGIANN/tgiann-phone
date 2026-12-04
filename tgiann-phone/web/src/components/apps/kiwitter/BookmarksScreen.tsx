import { useCallback, useEffect, useState } from "react";
import { Bookmark } from "lucide-react";
import { useAppDispatch } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { appendBookmarks, setBookmarks } from "@/store/socialSlice";
import FeedList from "@/components/social/FeedList";
import SocialTopBar, {
  SOCIAL_TOPBAR_H,
} from "@/components/social/SocialTopBar";
import { useSocialTheme } from "@/components/social/socialTheme";
import { kiwitterApi } from "@/components/apps/kiwitter/kiwitterApi";
import { KIWITTER_APP } from "@/components/apps/kiwitter/kiwitterAdapter";
import { kiwitterNav } from "@/components/apps/kiwitter/kiwitterNav";
import { useKiwitterState } from "@/components/apps/kiwitter/useKiwitterLoad";
import { useKiwitterDeletePost } from "@/components/apps/kiwitter/useKiwitterDeletePost";

/** Saved posts, newest first. Refetched on every open (rows stay while it loads); older pages by `before`. */
export default function BookmarksScreen() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const t = useSocialTheme();
  const page = useKiwitterState()?.bookmarks;
  const del = useKiwitterDeletePost();
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    kiwitterApi
      .bookmarks()
      .then((res) => {
        if (res?.ok)
          dispatch(
            setBookmarks({
              app: KIWITTER_APP,
              items: res.items ?? [],
              hasMore: res.hasMore === true,
            }),
          );
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [dispatch]);

  const loadMore = useCallback(() => {
    if (!page?.hasMore || loadingMore) return;
    setLoadingMore(true);
    kiwitterApi
      .bookmarks(page.items[page.items.length - 1]?.id)
      .then((res) => {
        if (res?.ok)
          dispatch(
            appendBookmarks({
              app: KIWITTER_APP,
              items: res.items ?? [],
              hasMore: res.hasMore === true,
            }),
          );
      })
      .catch(() => {})
      .finally(() => setLoadingMore(false));
  }, [page, loadingMore, dispatch]);

  return (
    <div className="absolute inset-0" style={{ background: t.bg }}>
      <FeedList
        mode="bookmarks"
        items={page?.items ?? []}
        hasMore={page?.hasMore === true}
        loading={loading}
        loadingMore={loadingMore}
        onLoadMore={loadMore}
        paddingStart={6}
        top={SOCIAL_TOPBAR_H}
        paddingEnd={40}
        emptyIcon={Bookmark}
        emptyTitle={lang("UI_SOCIAL_BOOKMARKS_EMPTY")}
        emptyDesc={lang("UI_SOCIAL_BOOKMARKS_EMPTY_DESC")}
        onDelete={del.request}
        canDelete={del.canDelete}
        className="absolute inset-x-0 bottom-0"
      />
      <SocialTopBar
        title={lang("UI_SOCIAL_BOOKMARKS")}
        onBack={kiwitterNav.pop}
        backLabel={lang("UI_SOCIAL_BACK")}
      />
      {del.dialog}
    </div>
  );
}
