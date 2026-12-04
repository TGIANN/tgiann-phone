import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAppDispatch } from "@/app/hooks";
import {
  appendPostSearch,
  setPostSearch,
  setPostSearchLoading,
} from "@/store/socialSlice";
import { kiwitterApi } from "@/components/apps/kiwitter/kiwitterApi";
import { KIWITTER_APP } from "@/components/apps/kiwitter/kiwitterAdapter";
import { useKiwitterState } from "@/components/apps/kiwitter/useKiwitterLoad";
import type { SocialPost } from "@/types/social";

const DEBOUNCE_MS = 300;
export const POST_SEARCH_MIN = 2;
const NONE: SocialPost[] = [];

/** Post text search (a `#tag` query searches the tag): debounced page 0, older pages by cursor. Rows live in the store so actions update them. */
export function useKiwitterPostSearch(raw: string) {
  const dispatch = useAppDispatch();
  const search = useKiwitterState()?.postSearch;
  const query = raw.trim();
  const valid = query.replace(/^#/, "").length >= POST_SEARCH_MIN;
  const [loadingMore, setLoadingMore] = useState(false);
  const requestId = useRef(0);

  useEffect(() => {
    if (!valid) return;
    const id = ++requestId.current;
    const timer = window.setTimeout(() => {
      dispatch(
        setPostSearchLoading({ app: KIWITTER_APP, query, loading: true }),
      );
      kiwitterApi
        .searchPosts(query)
        .then((res) => {
          if (id !== requestId.current) return;
          dispatch(
            setPostSearch({
              app: KIWITTER_APP,
              query,
              items: res?.ok ? (res.items ?? []) : [],
              hasMore: res?.ok === true && res.hasMore === true,
            }),
          );
        })
        .catch(() => {
          if (id === requestId.current)
            dispatch(
              setPostSearchLoading({
                app: KIWITTER_APP,
                query,
                loading: false,
              }),
            );
        });
    }, DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [query, valid, dispatch]);

  const current = search?.query === query ? search : undefined;
  const stored = search?.items;
  const items = useMemo(
    () => (valid ? (stored ?? NONE) : NONE),
    [valid, stored],
  );
  const hasMore = current?.hasMore === true;

  const loadMore = useCallback(() => {
    if (!current || !hasMore || loadingMore || items.length === 0) return;
    setLoadingMore(true);
    kiwitterApi
      .searchPosts(query, items[items.length - 1].id)
      .then((res) => {
        if (res?.ok)
          dispatch(
            appendPostSearch({
              app: KIWITTER_APP,
              query,
              items: res.items ?? [],
              hasMore: res.hasMore === true,
            }),
          );
      })
      .catch(() => {})
      .finally(() => setLoadingMore(false));
  }, [current, hasMore, loadingMore, items, query, dispatch]);

  const loading = valid && (!current || current.loading);
  return { valid, items, hasMore, loading, loadingMore, loadMore };
}
