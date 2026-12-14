import { useCallback, useEffect, useSyncExternalStore } from "react";
import { appMarketApi } from "@/components/apps/appmarket/appMarketApi";
import type { AppReview } from "@/types/apps";

interface ReviewPage {
  reviews: AppReview[];
  hasMore: boolean;
  loading: boolean;
  loaded: boolean;
}

const EMPTY: ReviewPage = { reviews: [], hasMore: false, loading: false, loaded: false };
let cache: Record<string, ReviewPage> = {};
const listeners = new Set<() => void>();

function patch(id: string, next: Partial<ReviewPage>) {
  cache = { ...cache, [id]: { ...(cache[id] ?? EMPTY), ...next } };
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

async function loadPage(id: string, reset: boolean) {
  const current = cache[id] ?? EMPTY;
  if (current.loading) return;
  const offset = reset ? 0 : current.reviews.length;
  patch(id, { loading: true });
  const res = await appMarketApi.reviews(id, offset).catch(() => ({ reviews: [], hasMore: false }));
  const base = reset ? [] : (cache[id]?.reviews ?? []);
  patch(id, { reviews: [...base, ...res.reviews], hasMore: res.hasMore, loading: false, loaded: true });
}

/** Refetches the first page (own review saved). */
export const reloadReviews = (id: string) => loadPage(id, true);

/** Newest-first review pages of one app, shared by the detail preview and the full list. `refresh` refetches page one on mount, else only when nothing is cached. */
export function useReviews(id: string, refresh = true) {
  const page = useSyncExternalStore(subscribe, () => cache[id] ?? EMPTY);
  useEffect(() => {
    if (refresh || !cache[id]?.loaded) void loadPage(id, true);
  }, [id, refresh]);
  const loadMore = useCallback(() => void loadPage(id, false), [id]);
  return { ...page, loadMore };
}
