import { useCallback, useEffect, useState } from "react";
import { useAppDispatch } from "@/app/hooks";
import { appendFeed, setFeed, setFeedLoading, showPendingPosts } from "@/store/socialSlice";
import type { SocialFeedMode } from "@/types/social";
import { useSocial, useSocialApp } from "@/components/social/SocialContext";

/** One feed of the current social app: first page once (or after `refresh`), next pages by cursor (`before` = last id).
 *  Deltas merge through the slice: counts stay live, other authors' posts wait behind `pendingCount` until `showPending`. */
export function useSocialFeed(mode: SocialFeedMode) {
  const dispatch = useAppDispatch();
  const { app, api } = useSocial();
  const { loaded, profile, feeds } = useSocialApp();
  const feed = feeds[mode];
  const [loadingMore, setLoadingMore] = useState(false);

  const refresh = useCallback(async () => {
    dispatch(setFeedLoading({ app, mode, loading: true }));
    const res = await api.feed(mode).catch(() => undefined);
    if (res?.ok) dispatch(setFeed({ app, mode, items: res.items ?? [], hasMore: res.hasMore === true }));
    else dispatch(setFeedLoading({ app, mode, loading: false }));
  }, [api, app, mode, dispatch]);

  useEffect(() => {
    if (!loaded || !profile || feed.loading) return;
    if (!feed.fetched || feed.needsRefresh) void refresh();
  }, [loaded, profile, feed.fetched, feed.needsRefresh, feed.loading, refresh]);

  const lastId = feed.items.length > 0 ? feed.items[feed.items.length - 1].id : undefined;

  const loadMore = useCallback(async () => {
    if (loadingMore || !feed.hasMore || lastId === undefined) return;
    setLoadingMore(true);
    try {
      const res = await api.feed(mode, lastId);
      if (res?.ok) dispatch(appendFeed({ app, mode, items: res.items ?? [], hasMore: res.hasMore === true }));
    } catch {
      // The loader row stays; scrolling asks again
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, feed.hasMore, lastId, api, app, mode, dispatch]);

  const hints = feed.hintCount;

  /** Buffered posts on top; with hints page 0 is refetched too. Resolves when the rows are final (then scroll to top). */
  const showPending = useCallback(async () => {
    dispatch(showPendingPosts({ app, mode }));
    if (hints > 0) await refresh();
  }, [dispatch, app, mode, hints, refresh]);

  return {
    items: feed.items,
    hasMore: feed.hasMore,
    loading: feed.loading,
    fetched: feed.fetched,
    loadingMore,
    pendingCount: feed.pending.length + feed.hintCount,
    refresh,
    loadMore,
    showPending,
  };
}
