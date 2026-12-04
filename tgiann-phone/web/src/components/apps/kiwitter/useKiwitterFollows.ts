import { useCallback, useEffect, useState } from "react";
import { useAppDispatch } from "@/app/hooks";
import { appendFollows, followsKey, setFollows } from "@/store/socialSlice";
import { kiwitterApi } from "@/components/apps/kiwitter/kiwitterApi";
import { KIWITTER_APP } from "@/components/apps/kiwitter/kiwitterAdapter";
import { useKiwitterState } from "@/components/apps/kiwitter/useKiwitterLoad";
import type { SocialFollowMode } from "@/types/social";

const call = (mode: SocialFollowMode, id: number, offset?: number) =>
  mode === "followers"
    ? kiwitterApi.followers(id, offset)
    : kiwitterApi.following(id, offset);

/** One follower / following list: page 0 refetched when shown (stored rows stay), next pages by offset. */
export function useKiwitterFollows(id: number, mode: SocialFollowMode) {
  const dispatch = useAppDispatch();
  const page = useKiwitterState()?.follows[followsKey(mode, id)];
  const key = `${mode}:${id}`;
  const [doneKey, setDoneKey] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    call(mode, id)
      .then((res) => {
        if (res?.ok)
          dispatch(
            setFollows({
              app: KIWITTER_APP,
              mode,
              id,
              items: res.items ?? [],
              hasMore: res.hasMore === true,
            }),
          );
      })
      .catch(() => {})
      .finally(() => setDoneKey(`${mode}:${id}`));
  }, [id, mode, dispatch]);

  const loadMore = useCallback(() => {
    if (!page?.hasMore || loadingMore) return;
    setLoadingMore(true);
    call(mode, id, page.items.length)
      .then((res) => {
        if (res?.ok)
          dispatch(
            appendFollows({
              app: KIWITTER_APP,
              mode,
              id,
              items: res.items ?? [],
              hasMore: res.hasMore === true,
            }),
          );
      })
      .catch(() => {})
      .finally(() => setLoadingMore(false));
  }, [id, mode, page, loadingMore, dispatch]);

  return {
    items: page?.items ?? [],
    hasMore: page?.hasMore === true,
    loading: doneKey !== key && !page,
    loadingMore,
    loadMore,
  };
}
