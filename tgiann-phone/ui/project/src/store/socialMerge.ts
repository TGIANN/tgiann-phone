import type { SocialPost, SocialProfile, SocialProfileSummary } from "@/types/social";
import type { SocialAppState } from "@/store/socialTypes";

export const merge = <T extends { id: number }>(current: T[], next: T[]) => {
  const seen = new Set(current.map((p) => p.id));
  return [...current, ...next.filter((p) => !seen.has(p.id))];
};

/** Every list that holds posts: feeds + their pending buffers, profile pages, reply pages, bookmarks, post search, hashtags. */
const lists = (a: SocialAppState): SocialPost[][] => [
  a.feeds.foryou.items,
  a.feeds.foryou.pending,
  a.feeds.following.items,
  a.feeds.following.pending,
  a.bookmarks.items,
  a.postSearch.items,
  ...Object.values(a.hashtags).map((p) => p.items),
  ...Object.values(a.profilePosts).map((p) => p.items),
  ...Object.values(a.replies).map((p) => p.items),
];

type Visit = (post: SocialPost, replace: (next: SocialPost) => void) => void;

/** Visits every stored top-level post slot (post map, lists, notification posts). */
const visitSlots = (a: SocialAppState, visit: Visit) => {
  for (const key of Object.keys(a.posts)) {
    const id = Number(key);
    visit(a.posts[id], (next) => (a.posts[id] = next));
  }
  for (const list of lists(a)) list.forEach((post, i) => visit(post, (next) => (list[i] = next)));
  for (const item of a.notifications.items) {
    if (item.post) visit(item.post, (next) => (item.post = next));
  }
};

/** Runs `fn` on every stored copy of post `id`, quoted copies included. */
export const eachCopy = (a: SocialAppState, id: number, fn: (post: SocialPost) => void) => {
  visitSlots(a, (post) => {
    if (post.id === id) fn(post);
    if (post.quote?.id === id) fn(post.quote);
  });
};

export const findPost = (a: SocialAppState, id: number): SocialPost | undefined => {
  let hit: SocialPost | undefined;
  visitSlots(a, (post) => {
    if (hit) return;
    if (post.id === id) hit = post;
    else if (post.quote?.id === id) hit = post.quote;
  });
  return hit;
};

/** Delta payloads carry no viewer state of this client: keep the local flags and poll vote of known copies. */
const keepLocal = (a: SocialAppState, post: SocialPost): SocialPost => {
  const known = findPost(a, post.id);
  if (!known) return post;
  const poll = post.poll && known.poll ? { ...post.poll, myVote: post.poll.myVote ?? known.poll.myVote ?? null } : post.poll;
  return { ...post, viewer: known.viewer, poll };
};

export const withLocalViewer = (a: SocialAppState, post: SocialPost): SocialPost => {
  const next = keepLocal(a, post);
  return next.quote ? { ...next, quote: keepLocal(a, next.quote) } : next;
};

export const replaceEverywhere = (a: SocialAppState, post: SocialPost) => {
  visitSlots(a, (p, replace) => {
    if (p.id === post.id) replace(post);
    else if (p.quote?.id === post.id) p.quote = { ...post, quote: null };
  });
};

/** New own post on top of the loaded feeds; the author's loaded profile page takes every kind. */
export const prependPost = (a: SocialAppState, post: SocialPost) => {
  const add = (page: { items: SocialPost[] }) => {
    if (!page.items.some((p) => p.id === post.id)) page.items.unshift(post);
  };
  if (post.kind !== "reply") {
    if (a.feeds.foryou.fetched) add(a.feeds.foryou);
    if (a.feeds.following.fetched) add(a.feeds.following);
  }
  const page = a.profilePosts[post.author.id];
  if (page) add(page);
};

export const removeEverywhere = (a: SocialAppState, id: number) => {
  delete a.posts[id];
  delete a.replies[id];
  const keep = (p: SocialPost) => p.id !== id && !(p.kind === "repost" && p.quote?.id === id);
  for (const feed of Object.values(a.feeds)) {
    feed.items = feed.items.filter(keep);
    feed.pending = feed.pending.filter(keep);
  }
  a.bookmarks.items = a.bookmarks.items.filter(keep);
  a.postSearch.items = a.postSearch.items.filter(keep);
  for (const page of Object.values(a.hashtags)) page.items = page.items.filter(keep);
  for (const page of Object.values(a.profilePosts)) page.items = page.items.filter(keep);
  for (const page of Object.values(a.replies)) page.items = page.items.filter(keep);
  for (const item of a.notifications.items) if (item.post?.id === id) item.post = null;
};

export const storeProfile = (a: SocialAppState, profile: SocialProfile, own = false) => {
  a.profiles[profile.id] = { ...a.profiles[profile.id], ...profile };
  if (own || profile.mine || a.profile?.id === profile.id) a.profile = { ...a.profile, ...profile, mine: true };
};

/** Badge / name change of a profile: every cached post by that author (quotes and notification actors too) takes the new summary. */
export const refreshAuthor = (a: SocialAppState, profile: SocialProfileSummary) => {
  const patch = { handle: profile.handle, displayName: profile.displayName, avatarUrl: profile.avatarUrl, verified: profile.verified, premium: profile.premium, badges: profile.badges, badge: profile.badge };
  visitSlots(a, (post) => {
    if (post.author.id === profile.id) Object.assign(post.author, patch);
    if (post.quote?.author.id === profile.id) Object.assign(post.quote.author, patch);
  });
  for (const item of a.notifications.items) if (item.actor.id === profile.id) Object.assign(item.actor, patch);
};
