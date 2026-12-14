import { useCallback, useEffect, useState } from "react";
import { Hash } from "lucide-react";
import { useAppDispatch } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { appendHashtag, setHashtag } from "@/store/socialSlice";
import FeedList from "@/components/social/FeedList";
import HashtagHeader from "@/components/social/HashtagHeader";
import SocialTopBar, {
  SOCIAL_TOPBAR_H,
} from "@/components/social/SocialTopBar";
import { useSocialTheme } from "@/components/social/socialTheme";
import { kiwitterApi } from "@/components/apps/kiwitter/kiwitterApi";
import { KIWITTER_APP } from "@/components/apps/kiwitter/kiwitterAdapter";
import { kiwitterNav } from "@/components/apps/kiwitter/kiwitterNav";
import { useKiwitterState } from "@/components/apps/kiwitter/useKiwitterLoad";
import { useKiwitterDeletePost } from "@/components/apps/kiwitter/useKiwitterDeletePost";
import ComposeFab from "@/components/apps/kiwitter/ComposeFab";

/** Posts carrying one tag, newest first; refetched on open (stored rows stay meanwhile). The FAB drafts a post with the tag. */
export default function HashtagScreen({ tag }: { tag: string }) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const t = useSocialTheme();
  const page = useKiwitterState()?.hashtags[tag];
  const del = useKiwitterDeletePost();
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    kiwitterApi
      .hashtag(tag)
      .then((res) => {
        if (res?.ok)
          dispatch(
            setHashtag({
              app: KIWITTER_APP,
              tag,
              items: res.items ?? [],
              hasMore: res.hasMore === true,
              count: res.count,
            }),
          );
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [tag, dispatch]);

  const loadMore = useCallback(() => {
    if (!page?.hasMore || loadingMore) return;
    setLoadingMore(true);
    kiwitterApi
      .hashtag(tag, page.items[page.items.length - 1]?.id)
      .then((res) => {
        if (res?.ok)
          dispatch(
            appendHashtag({
              app: KIWITTER_APP,
              tag,
              items: res.items ?? [],
              hasMore: res.hasMore === true,
            }),
          );
      })
      .catch(() => {})
      .finally(() => setLoadingMore(false));
  }, [tag, page, loadingMore, dispatch]);

  return (
    <div className="absolute inset-0" style={{ background: t.bg }}>
      <FeedList
        mode={`hashtag-${tag}`}
        items={page?.items ?? []}
        hasMore={page?.hasMore === true}
        loading={loading}
        loadingMore={loadingMore}
        onLoadMore={loadMore}
        header={<HashtagHeader tag={tag} count={page?.count} />}
        paddingStart={6}
        top={SOCIAL_TOPBAR_H}
        paddingEnd={100}
        emptyIcon={Hash}
        emptyTitle={lang("UI_SOCIAL_HASHTAG_EMPTY")}
        emptyDesc=""
        onDelete={del.request}
        canDelete={del.canDelete}
        className="absolute inset-x-0 bottom-0"
      />
      <SocialTopBar
        title={`#${tag}`}
        onBack={kiwitterNav.pop}
        backLabel={lang("UI_SOCIAL_BACK")}
      />
      <ComposeFab visible body={`#${tag} `} bottom={32} />
      {del.dialog}
    </div>
  );
}
