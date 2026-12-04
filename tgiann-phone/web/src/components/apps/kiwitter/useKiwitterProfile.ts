import { useCallback, useEffect, useRef, useState } from "react";
import { useAppDispatch } from "@/app/hooks";
import {
  appendProfilePosts,
  setFollowing,
  setProfile,
  setProfilePosts,
} from "@/store/socialSlice";
import { kiwitterApi } from "@/components/apps/kiwitter/kiwitterApi";
import { KIWITTER_APP } from "@/components/apps/kiwitter/kiwitterAdapter";
import {
  useKiwitterState,
  useKiwitterToast,
} from "@/components/apps/kiwitter/useKiwitterLoad";

/** A profile screen's data: fetched on open (by id or handle), posts paged, follow toggled in place. */
export function useKiwitterProfile(ref: number | string) {
  const dispatch = useAppDispatch();
  const toast = useKiwitterToast();
  const state = useKiwitterState();
  const [id, setId] = useState<number | null>(
    typeof ref === "number" ? ref : null,
  );
  const [missing, setMissing] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);
  const loadingMore = useRef(false);

  useEffect(() => {
    kiwitterApi
      .profile(ref)
      .then((res) => {
        if (!res?.ok || !res.profile) {
          setMissing(true);
          return;
        }
        dispatch(setProfile({ app: KIWITTER_APP, profile: res.profile }));
        dispatch(
          setProfilePosts({
            app: KIWITTER_APP,
            id: res.profile.id,
            items: res.posts?.items ?? [],
            hasMore: res.posts?.hasMore === true,
          }),
        );
        setId(res.profile.id);
      })
      .catch(() => setMissing(true));
  }, [ref, dispatch]);

  const profile = id === null ? undefined : state?.profiles[id];
  const page = id === null ? undefined : state?.profilePosts[id];

  const loadMore = useCallback(() => {
    if (id === null || !page?.hasMore || loadingMore.current) return;
    loadingMore.current = true;
    kiwitterApi
      .profilePosts(id, page.items[page.items.length - 1]?.id)
      .then((res) => {
        if (res?.ok)
          dispatch(
            appendProfilePosts({
              app: KIWITTER_APP,
              id,
              items: res.items ?? [],
              hasMore: res.hasMore === true,
            }),
          );
      })
      .catch(() => {})
      .finally(() => {
        loadingMore.current = false;
      });
  }, [id, page, dispatch]);

  const toggleFollow = () => {
    if (!profile || profile.mine || followBusy) return;
    const target = profile.id;
    const next = !profile.viewer?.following;
    setFollowBusy(true);
    kiwitterApi
      .follow(target, next)
      .then((res) => {
        if (!res?.ok) return toast(res);
        dispatch(
          setFollowing({
            app: KIWITTER_APP,
            id: target,
            following: res.following ?? next,
            followersCount: res.followersCount ?? profile.followersCount,
          }),
        );
      })
      .catch(() => toast(undefined))
      .finally(() => setFollowBusy(false));
  };

  return {
    profile,
    missing,
    posts: page?.items ?? [],
    hasMore: page?.hasMore === true,
    loadMore,
    toggleFollow,
    followBusy,
  };
}
