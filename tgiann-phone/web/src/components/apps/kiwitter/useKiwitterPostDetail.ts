import { useCallback, useEffect, useState } from "react";
import { useAppDispatch } from "@/app/hooks";
import { appendReplies, setReplies, upsertPost } from "@/store/socialSlice";
import { kiwitterApi } from "@/components/apps/kiwitter/kiwitterApi";
import { KIWITTER_APP } from "@/components/apps/kiwitter/kiwitterAdapter";
import { findKiwitterPost } from "@/components/apps/kiwitter/kiwitterFindPost";
import { useKiwitterState } from "@/components/apps/kiwitter/useKiwitterLoad";

/** Detail screen data: the post (store copy first, refreshed by `kiwitterPost`) and its replies, oldest first, paged by `after`. */
export function useKiwitterPostDetail(id: number) {
  const dispatch = useAppDispatch();
  const state = useKiwitterState();
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    let alive = true;
    kiwitterApi
      .post(id)
      .then((res) => {
        if (!alive || !res?.ok || !res.post) return;
        dispatch(upsertPost({ app: KIWITTER_APP, post: res.post }));
        dispatch(
          setReplies({
            app: KIWITTER_APP,
            id,
            items: res.replies?.items ?? [],
            hasMore: res.replies?.hasMore === true,
          }),
        );
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [id, dispatch]);

  const page = state?.replies[id];

  const loadMore = useCallback(() => {
    if (!page?.hasMore || loadingMore) return;
    setLoadingMore(true);
    kiwitterApi
      .replies(id, page.items[page.items.length - 1]?.id)
      .then((res) => {
        if (res?.ok)
          dispatch(
            appendReplies({
              app: KIWITTER_APP,
              id,
              items: res.items ?? [],
              hasMore: res.hasMore === true,
            }),
          );
      })
      .catch(() => {})
      .finally(() => setLoadingMore(false));
  }, [id, page, loadingMore, dispatch]);

  return {
    post: findKiwitterPost(state, id),
    loading,
    replies: page?.items ?? [],
    hasMore: page?.hasMore === true,
    loadingMore,
    loadMore,
  };
}
