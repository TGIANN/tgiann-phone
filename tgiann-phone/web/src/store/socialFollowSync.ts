import type { SocialPost, SocialProfileSummary } from "@/types/social";
import type { SocialAppState } from "@/store/socialTypes";

/** Does the viewer follow `id`? Full profile first, then the flag cache, then the caller's row value. */
export const isFollowing = (a: SocialAppState, id: number, fallback = false): boolean => a.profiles[id]?.viewer?.following ?? a.followFlags[id] ?? fallback;

const listedFollow = (a: SocialAppState, id: number): boolean | undefined => {
  for (const page of Object.values(a.follows)) {
    const hit = page.items.find((i) => i.id === id);
    if (hit) return hit.following;
  }
  return undefined;
};

/** One follow change everywhere: target profile + its follower count, own following count, flag cache, list rows; the following feed goes stale. */
export const applyFollow = (a: SocialAppState, id: number, following: boolean, followersCount?: number) => {
  const was = isFollowing(a, id, listedFollow(a, id) ?? !following);
  const changed = was !== following;
  const target = a.profiles[id];
  if (target) {
    target.viewer = { ...target.viewer, followedBy: target.viewer?.followedBy ?? false, following };
    if (followersCount !== undefined) target.followersCount = followersCount;
    else if (changed) target.followersCount = Math.max(0, target.followersCount + (following ? 1 : -1));
  }
  if (a.profile && changed) {
    a.profile.followingCount = Math.max(0, a.profile.followingCount + (following ? 1 : -1));
    if (a.profiles[a.profile.id]) a.profiles[a.profile.id].followingCount = a.profile.followingCount;
  }
  a.followFlags[id] = following;
  for (const page of Object.values(a.follows)) for (const item of page.items) if (item.id === id) item.following = following;
  a.feeds.following.fetched = false;
};

/** A blocked pair: the author's posts (and reposts of them) leave feeds, search, tag and reply lists; no follow suggestion either. */
export const dropAuthor = (a: SocialAppState, id: number) => {
  const keep = (p: SocialPost) => p.author.id !== id && !(p.kind === "repost" && p.quote?.author.id === id);
  for (const feed of Object.values(a.feeds)) {
    feed.items = feed.items.filter(keep);
    feed.pending = feed.pending.filter(keep);
  }
  a.postSearch.items = a.postSearch.items.filter(keep);
  for (const page of Object.values(a.hashtags)) page.items = page.items.filter(keep);
  for (const page of Object.values(a.replies)) page.items = page.items.filter(keep);
  for (const page of Object.values(a.profilePosts)) page.items = page.items.filter(keep);
  if (a.profilePosts[id]) a.profilePosts[id] = { items: [], hasMore: false };
  a.bookmarks.items = a.bookmarks.items.filter(keep);
  if (a.explore) a.explore.suggestions = a.explore.suggestions.filter((p) => p.id !== id);
};

/** Block / unblock: follows dropped both ways, the author's posts leave feeds, search and tag lists, the block list follows. */
export const applyBlock = (a: SocialAppState, id: number, on: boolean, profile?: SocialProfileSummary) => {
  if (on) {
    if (isFollowing(a, id, listedFollow(a, id) ?? false)) applyFollow(a, id, false);
    const target = a.profiles[id];
    if (target?.viewer?.followedBy && a.profile) {
      a.profile.followersCount = Math.max(0, a.profile.followersCount - 1);
      if (a.profiles[a.profile.id]) a.profiles[a.profile.id].followersCount = a.profile.followersCount;
    }
    dropAuthor(a, id);
    if (a.blocked && profile && !a.blocked.some((p) => p.id === id)) a.blocked.unshift(profile);
  } else if (a.blocked) {
    a.blocked = a.blocked.filter((p) => p.id !== id);
  }
  const target = a.profiles[id];
  if (target) target.viewer = { following: on ? false : (target.viewer?.following ?? false), followedBy: on ? false : (target.viewer?.followedBy ?? false), blocked: on, blockedBy: target.viewer?.blockedBy };
};
