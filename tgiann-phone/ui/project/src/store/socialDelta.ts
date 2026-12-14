import type { SocialBan, SocialDelta, SocialPost, SocialProfile, SocialProfileSummary } from "@/types/social";
import { emptyFeed, type SocialAppState, type SocialSnapshotPayload } from "@/store/socialTypes";
import { eachCopy, findPost, prependPost, refreshAuthor, removeEverywhere, replaceEverywhere, storeProfile, withLocalViewer } from "@/store/socialMerge";
import { applyPoll } from "@/store/socialReactions";
import { dropAuthor } from "@/store/socialFollowSync";

/** Optional profile fields a server profile leaves out when they are empty. */
const CLEARABLE: Partial<SocialProfile> = { avatarUrl: undefined, bannerUrl: undefined, bio: undefined, location: undefined };

/** Lua drops nil fields: a permanent ban arrives without `until`. */
export const normalizeBan = (raw: SocialBan | null | undefined): SocialBan | null => {
  if (!raw || typeof raw !== "object") return null;
  const until = typeof raw.until === "number" ? raw.until : null;
  return { reason: typeof raw.reason === "string" && raw.reason !== "" ? raw.reason : null, bannedAt: typeof raw.bannedAt === "number" ? raw.bannedAt : 0, until, permanent: until === null };
};

/** Chat name of a deleted account: empty handle, the UI shows the "Deleted account" label. */
export const deletedProfileSummary = (id: number): SocialProfileSummary => ({ id, handle: "", displayName: "", avatarUrl: null, verified: false, premium: false });

/** Reply under its open parent (once), parent reply count bumped; also on the author's loaded profile page. */
const addReply = (a: SocialAppState, post: SocialPost) => {
  const page = post.parentId !== null ? a.replies[post.parentId] : undefined;
  if (page && !page.items.some((p) => p.id === post.id)) {
    page.items.push(post);
    eachCopy(a, post.parentId as number, (parent) => (parent.counts.replies += 1));
  }
  const own = a.profilePosts[post.author.id];
  if (own && !own.items.some((p) => p.id === post.id)) own.items.unshift(post);
};

/** Another author's top-level post: buffered for the "new posts" pill, never straight into the rows. */
const bufferPost = (a: SocialAppState, post: SocialPost) => {
  for (const feed of Object.values(a.feeds)) {
    if (!feed.fetched) continue;
    if (feed.items.some((p) => p.id === post.id) || feed.pending.some((p) => p.id === post.id)) continue;
    feed.pending.unshift(post);
  }
  const page = a.profilePosts[post.author.id];
  if (page && !page.items.some((p) => p.id === post.id)) page.items.unshift(post);
};

/** Session snapshot; `online` seeds presence (a non-array is an empty Lua table). */
export const applySnapshot = (a: SocialAppState, p: SocialSnapshotPayload) => {
  a.loaded = true;
  a.banned = normalizeBan(p.banned);
  a.signedOut = p.signedOut === true;
  a.accounts = Array.isArray(p.accounts) ? p.accounts : [];
  a.canCreate = p.canCreate === true;
  a.profileLimit = typeof p.profileLimit === "number" ? p.profileLimit : 0;
  a.owned = p.owned === true;
  if (!a.signedOut) a.notice = null;
  a.limits = p.limits;
  a.plans = p.plans ?? null;
  a.features = p.features ?? null;
  a.profile = p.profile ? { ...p.profile, mine: true } : null;
  if (a.profile) a.profiles[a.profile.id] = a.profile;
  if (p.feed) a.feeds.foryou = { ...emptyFeed(), items: p.feed.items, hasMore: p.feed.hasMore, fetched: true };
  if (p.unread !== undefined) a.notifications.unread = p.unread;
  a.online = {};
  if (Array.isArray(p.online)) for (const id of p.online) a.online[id] = true;
};

export const applyDelta = (a: SocialAppState, delta: SocialDelta) => {
  switch (delta.type) {
    case "post": {
      // A known id is an edit: replaced in place, never buffered or counted again
      const known = findPost(a, delta.post.id) !== undefined;
      const post = withLocalViewer(a, delta.post);
      replaceEverywhere(a, post);
      if (known) break;
      if (post.kind === "reply") addReply(a, post);
      else if (a.profile && post.author.id === a.profile.id) prependPost(a, post);
      else bufferPost(a, post);
      break;
    }
    case "postRemoved":
      removeEverywhere(a, delta.id);
      break;
    case "profile":
      // A full profile from the server: fields it left out were cleared (a removed photo arrives without avatarUrl)
      storeProfile(a, { ...CLEARABLE, ...delta.profile });
      refreshAuthor(a, delta.profile);
      if (delta.profile.id !== a.profile?.id && (delta.profile.viewer?.blocked || delta.profile.viewer?.blockedBy)) dropAuthor(a, delta.profile.id);
      break;
    case "counts":
      eachCopy(a, delta.id, (post) => Object.assign(post.counts, delta.counts));
      break;
    case "poll":
      applyPoll(a, delta.id, { ...delta.poll, myVote: undefined });
      break;
    case "feedHint":
      if (a.feeds.foryou.fetched && !a.feeds.foryou.items.some((p) => p.id === delta.id)) a.feeds.foryou.hintCount += 1;
      break;
    case "notif":
      if (a.notifications.fetched && !a.notifications.items.some((n) => n.id === delta.item.id)) a.notifications.items.unshift(delta.item);
      a.notifications.unread = delta.unread;
      break;
    case "banned":
      a.banned = normalizeBan(delta.ban);
      break;
    case "unbanned":
      a.banned = null;
      break;
    case "profileDeleted":
      dropAuthor(a, delta.id);
      delete a.profiles[delta.id];
      delete a.followFlags[delta.id];
      if (a.addressNames[delta.id]) a.addressNames[delta.id] = deletedProfileSummary(delta.id);
      delete a.online[delta.id];
      break;
    case "presence":
      if (delta.online) a.online[delta.id] = true;
      else delete a.online[delta.id];
      break;
    case "config":
      a.limits = delta.limits;
      a.plans = delta.plans;
      a.features = delta.features;
      break;
  }
};
