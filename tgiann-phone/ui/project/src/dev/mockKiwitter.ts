import type { SocialBadge, SocialBan, SocialCreateInput, SocialFeedMode, SocialProfilePatch } from "@/types/social";
import { MOCK_KIWITTER_LIMITS, MOCK_KIWITTER_ONLINE, MOCK_PAGE, addPost, badgesOf, byId, livePost, mock, mockAccountList, mockBadges, mockCanCreate, mockEmailFields, mockLogins, notifs, own, pageAfter, pageBefore, posts, profiles, summary, toPayload, withViewer, type MockPost } from "@/dev/mockKiwitterStore";
import { mockKiwitterBadgeFeatures, mockKiwitterOwnPlanProfile, mockKiwitterPlanConfigs } from "@/dev/mockKiwitterPlans";

export { MOCK_KIWITTER_LIMITS } from "@/dev/mockKiwitterStore";
export * from "@/dev/mockKiwitterActions";
export * from "@/dev/mockKiwitterDiscovery";
export * from "@/dev/mockKiwitterPlans";

/** Stateful browser-mode backend for Kiwitter. Only reached behind `__PHONE_MOCK__` in kiwitterApi. */
const live = (filter: (p: MockPost) => boolean) => posts.filter((p) => !p.deleted && !mock.blocked.has(p.authorId) && filter(p));
const payloadPage = (page: { items: MockPost[]; hasMore: boolean }) => ({ ok: true, items: page.items.map((p) => toPayload(p)), hasMore: page.hasMore });

let ownBan: SocialBan | null = null;

/** Dev toggle: bans the own account for 7 days with a reason, or lifts it. */
export function mockKiwitterToggleBan(): SocialBan | null {
  ownBan = ownBan ? null : { reason: "Spamming the same ad in every reply", bannedAt: Date.now(), until: Date.now() + 7 * 86_400_000, permanent: false };
  return ownBan;
}

export function mockKiwitterData() {
  const self = own();
  const accounts = mockAccountList();
  if (!self || mock.signedOut) return { ok: true, signedOut: true, profile: null, accounts, canCreate: mockCanCreate(), profileLimit: mockLogins.limit, limits: MOCK_KIWITTER_LIMITS, feed: { items: [], hasMore: false }, unread: 0, plans: mockKiwitterPlanConfigs(), features: mockKiwitterBadgeFeatures() };
  const profile = mockKiwitterOwnPlanProfile();
  return {
    ok: true,
    banned: ownBan ?? undefined,
    profile: profile ? { ...profile, hasPassword: mockLogins.passwords.has(self.id), ...mockEmailFields(self.id) } : null,
    owned: mockLogins.owned.has(self.id),
    accounts,
    canCreate: mockCanCreate(),
    profileLimit: mockLogins.limit,
    limits: MOCK_KIWITTER_LIMITS,
    feed: mockKiwitterFeed("foryou"),
    unread: notifs.filter((n) => !n.seen).length,
    plans: mockKiwitterPlanConfigs(), features: mockKiwitterBadgeFeatures(),
    online: ownBan ? [] : MOCK_KIWITTER_ONLINE,
  };
}

export function mockKiwitterFeed(mode: SocialFeedMode, before?: number) {
  const rows = live((p) => (p.kind === "post" || p.kind === "quote") && (mode === "foryou" || p.authorId === mock.ownId || mock.following.has(p.authorId)));
  return payloadPage(pageBefore(rows, before, MOCK_PAGE.feed));
}

export function mockKiwitterProfile(ref: number | string) {
  const p = typeof ref === "number" ? byId(ref) : profiles.find((x) => x.handle === ref);
  if (!p) return { ok: false, error: "UI_SOCIAL_MSG_NOT_FOUND" };
  return { ok: true, profile: withViewer(p), posts: mockKiwitterProfilePosts(p.id) };
}

export function mockKiwitterProfilePosts(id: number, before?: number) {
  return payloadPage(pageBefore(live((p) => p.authorId === id), before, MOCK_PAGE.feed));
}

export function mockKiwitterPost(id: number) {
  const post = livePost(id);
  if (!post) return { ok: false, error: "UI_SOCIAL_MSG_NOT_FOUND" };
  const replies = mockKiwitterReplies(id);
  return { ok: true, post: toPayload(post), replies: { items: replies.items, hasMore: replies.hasMore } };
}

export function mockKiwitterReplies(id: number, after?: number) {
  return payloadPage(pageAfter(live((p) => p.kind === "reply" && p.parentId === id), after, MOCK_PAGE.replies));
}

export function mockKiwitterCreatePost(input: SocialCreateInput) {
  const author = own();
  if (!author) return { ok: false, error: "UI_SOCIAL_MSG_FAILED" };
  const body = input.body?.trim() || null;
  const media = input.media ?? [];
  const kind = input.kind ?? "post";
  if (!body && media.length === 0) return { ok: false, error: "UI_SOCIAL_MSG_EMPTY_POST" };
  const options = input.poll?.options.map((o) => o.trim()).filter(Boolean) ?? [];
  if (input.poll && (options.length < 2 || options.length > 4 || media.length > 0 || kind === "reply")) return { ok: false, error: "UI_SOCIAL_MSG_POLL_INVALID" };
  const refId = kind === "reply" ? input.parentId : kind === "quote" ? input.quoteId : undefined;
  if (kind !== "post" && (refId === undefined || !livePost(refId))) return { ok: false, error: "UI_SOCIAL_MSG_NOT_FOUND" };
  const poll = input.poll ? { options, votes: options.map(() => 0), endsAt: Date.now() + input.poll.durationMinutes * 60_000, myVote: null } : null;
  const post = addPost({ kind, authorId: author.id, body, media, poll, parentId: kind === "reply" ? (refId ?? null) : null, quoteId: kind === "quote" ? (refId ?? null) : null });
  author.postsCount += 1;
  return { ok: true, post: toPayload(post), message: kind === "reply" ? "UI_SOCIAL_MSG_REPLIED" : "UI_SOCIAL_MSG_POSTED" };
}

export function mockKiwitterDeletePost(id: number) {
  const post = livePost(id);
  if (!post || post.authorId !== mock.ownId) return { ok: false, error: "UI_SOCIAL_MSG_NOT_FOUND" };
  post.deleted = true;
  const ref = livePost(post.parentId ?? post.quoteId ?? -1);
  if (ref && post.kind === "reply") ref.counts.replies -= 1;
  if (ref && post.kind === "quote") ref.counts.quotes -= 1;
  if (ref && post.kind === "repost") ref.counts.reposts -= 1;
  return { ok: true };
}

export function mockKiwitterFollow(id: number, follow: boolean) {
  const p = byId(id);
  if (!p) return { ok: false, error: "UI_SOCIAL_MSG_NOT_FOUND" };
  if (follow && !mock.following.has(id)) p.followersCount += 1;
  if (!follow && mock.following.has(id)) p.followersCount -= 1;
  if (follow) mock.following.add(id);
  else mock.following.delete(id);
  return { ok: true, following: follow, followersCount: p.followersCount };
}

export function mockKiwitterSearch(query: string) {
  const q = query.trim().replace(/^@/, "").toLowerCase();
  const items = q ? profiles.filter((p) => p.handle.includes(q) || p.displayName.toLowerCase().includes(q)).map(summary) : [];
  return { ok: true, items };
}

export function mockKiwitterUpdateProfile(patch: SocialProfilePatch) {
  const profile = own();
  if (!profile) return { ok: false, error: "UI_SOCIAL_MSG_FAILED" };
  Object.assign(profile, patch);
  if (profile.avatarUrl === "") profile.avatarUrl = null;
  if (profile.bannerUrl === "") profile.bannerUrl = null;
  return { ok: true, profile: withViewer(profile), message: "UI_SOCIAL_MSG_SAVED" };
}

export function mockKiwitterSetBadgePref(badge: SocialBadge | null) {
  const profile = own();
  if (!profile || (badge && !badgesOf(profile).includes(badge))) return { ok: false, error: "UI_SOCIAL_MSG_FAILED" };
  if (badge) mockBadges.pref.set(profile.id, badge);
  else mockBadges.pref.delete(profile.id);
  return { ok: true, profile: mockKiwitterOwnPlanProfile() ?? withViewer(profile) };
}
