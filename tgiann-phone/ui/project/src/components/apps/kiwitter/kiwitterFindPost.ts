import type { SocialAppState } from "@/store/socialSlice";
import type { SocialPost } from "@/types/social";

/** Any stored copy of post `id` (cache, feeds, profile pages, replies, bookmarks, notifications, quoted copies). */
export function findKiwitterPost(
  state: SocialAppState | undefined,
  id: number | null | undefined,
): SocialPost | undefined {
  if (!state || id === null || id === undefined) return undefined;
  if (state.posts[id]) return state.posts[id];
  const lists: SocialPost[][] = [
    state.feeds.foryou.items,
    state.feeds.following.items,
    ...Object.values(state.profilePosts).map((p) => p.items),
    ...Object.values(state.replies).map((p) => p.items),
    state.bookmarks.items,
    state.notifications.items.flatMap((n) => (n.post ? [n.post] : [])),
  ];
  for (const list of lists) {
    for (const post of list) {
      if (post.id === id) return post;
      if (post.quote?.id === id) return post.quote;
    }
  }
  return undefined;
}
