import { useCallback, useEffect, useRef, useState } from "react";
import { useAppDispatch } from "@/app/hooks";
import {
  appendNotifications,
  markNotificationsSeen,
  setNotifications,
} from "@/store/socialSlice";
import { kiwitterApi } from "@/components/apps/kiwitter/kiwitterApi";
import { KIWITTER_APP } from "@/components/apps/kiwitter/kiwitterAdapter";
import { useKiwitterState } from "@/components/apps/kiwitter/useKiwitterLoad";

/** Notifications tab data: first page once, older pages by `before`, marked seen while the tab is shown.
 *  Rows that were unseen when the tab showed them keep their highlight for this visit (`fresh`). */
export function useKiwitterNotifications() {
  const dispatch = useAppDispatch();
  const state = useKiwitterState()?.notifications;
  const fetched = state?.fetched === true;
  const unread = state?.unread ?? 0;
  const items = state?.items;
  const [loadingMore, setLoadingMore] = useState(false);
  const [fresh, setFresh] = useState<ReadonlySet<number>>(() => new Set());
  const marking = useRef(false);

  useEffect(() => {
    if (fetched) return;
    kiwitterApi
      .notifications()
      .then((res) => {
        if (res?.ok)
          dispatch(
            setNotifications({
              app: KIWITTER_APP,
              items: res.items ?? [],
              hasMore: res.hasMore === true,
              unread: res.unread ?? 0,
            }),
          );
      })
      .catch(() => {});
  }, [fetched, dispatch]);

  useEffect(() => {
    if (!fetched || unread <= 0 || marking.current) return;
    marking.current = true;
    const unseen = (items ?? []).filter((n) => !n.seen).map((n) => n.id);
    kiwitterApi
      .notificationsSeen()
      .then((res) => {
        if (!res?.ok) return;
        setFresh((prev) => new Set([...prev, ...unseen]));
        dispatch(markNotificationsSeen(KIWITTER_APP));
      })
      .catch(() => {})
      .finally(() => {
        marking.current = false;
      });
  }, [fetched, unread, items, dispatch]);

  const loadMore = useCallback(() => {
    if (!state?.hasMore || loadingMore) return;
    setLoadingMore(true);
    kiwitterApi
      .notifications(state.items[state.items.length - 1]?.id)
      .then((res) => {
        if (res?.ok)
          dispatch(
            appendNotifications({
              app: KIWITTER_APP,
              items: res.items ?? [],
              hasMore: res.hasMore === true,
              unread: res.unread ?? 0,
            }),
          );
      })
      .catch(() => {})
      .finally(() => setLoadingMore(false));
  }, [state, loadingMore, dispatch]);

  return {
    items: items ?? [],
    fetched,
    hasMore: state?.hasMore === true,
    loadingMore,
    loadMore,
    fresh,
  };
}
