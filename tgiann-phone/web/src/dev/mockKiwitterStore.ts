import type { SocialBadge, SocialLimits, SocialLoginAccount, SocialNotification, SocialPage, SocialPoll, SocialPost, SocialProfile, SocialProfileSummary } from "@/types/social";
import { mockAvatar, mockPhoto } from "@/dev/mockMedia";

/** In-memory Kiwitter backend state shared by the dev mocks (browser mode only). */
const now = Date.now();
const MIN = 60_000;

export const MOCK_KIWITTER_LIMITS: SocialLimits = { bodyMax: 280, mediaMax: 2, bioMax: 160, handleMin: 3, handleMax: 20 };
/** DM partners online in the snapshot (Marlo, Juno; both have a DM thread in mockKiwitterChat). */
export const MOCK_KIWITTER_ONLINE = [2, 4];

/** Small pages so cursor paging is exercised in the browser. */
export const MOCK_PAGE = { feed: 8, replies: 2, notifications: 4, bookmarks: 6 };

export interface MockPoll {
  options: string[];
  votes: number[];
  endsAt: number;
  myVote: number | null;
}

export interface MockPost {
  id: number;
  kind: SocialPost["kind"];
  authorId: number;
  body: string | null;
  media: string[];
  createdAt: number;
  parentId: number | null;
  quoteId: number | null;
  poll: MockPoll | null;
  counts: SocialPost["counts"];
  liked: boolean;
  bookmarked: boolean;
  deleted: boolean;
  editedAt?: number | null;
  editCount?: number;
}

export interface MockNotif {
  id: number;
  kind: SocialNotification["kind"];
  actorId: number;
  postId: number | null;
  seen: boolean;
  createdAt: number;
}

export const profiles: SocialProfile[] = [
  { id: 1, handle: "nova_drift", displayName: "Nova Drift", avatarUrl: mockAvatar("kiwitter-nova"), verified: true, premium: false, bio: "Night drives, coffee and #vinewood sunsets. Ask @marlo_k about the race.", bannerUrl: mockPhoto("kiwitter-banner1"), location: "Los Santos", createdAt: now - 400 * 86_400_000, postsCount: 9, followersCount: 149, followingCount: 143 },
  { id: 2, handle: "marlo_k", displayName: "Marlo Keats", avatarUrl: mockAvatar("kiwitter-marlo"), verified: false, premium: true, bio: "Mechanic at the pier. #cars", bannerUrl: null, location: "Del Perro", createdAt: now - 90 * 86_400_000, postsCount: 8, followersCount: 32, followingCount: 18 },
  { id: 3, handle: "rue_castell", displayName: "Rue Castell", avatarUrl: mockAvatar("kiwitter-rue"), verified: false, premium: false, bio: "Organizing the Friday car meets", bannerUrl: mockPhoto("kiwitter-banner3"), location: "Sandy Shores", createdAt: now - 30 * 86_400_000, postsCount: 5, followersCount: 410, followingCount: 12 },
  { id: 4, handle: "juno_vale", displayName: "Juno Vale", avatarUrl: mockAvatar("kiwitter-juno"), verified: true, premium: false, bio: "Photos of the city at night #vinewood", bannerUrl: null, location: "Rockford Hills", createdAt: now - 60 * 86_400_000, postsCount: 2, followersCount: 88, followingCount: 40 },
  { id: 5, handle: "tate_orr", displayName: "Tate Orr", avatarUrl: null, verified: false, premium: false, bio: null, bannerUrl: null, location: null, createdAt: now - 5 * 86_400_000, postsCount: 1, followersCount: 3, followingCount: 9 },
];

export const mock = { ownId: 1 as number | null, following: new Set<number>([2]), nextPostId: 1, nextNotifId: 1, viewed: new Set<number>(), blocked: new Set<number>(), reported: new Set<string>(), signedOut: false };
export const posts: MockPost[] = [];
export const notifs: MockNotif[] = [];

export const byId = (id: number) => profiles.find((p) => p.id === id);
export const own = () => (mock.ownId === null ? undefined : byId(mock.ownId));
export const livePost = (id: number) => posts.find((p) => p.id === id && !p.deleted);
/** City-granted badges and the picked badge per profile id (the admin mock toggles the grants). */
export const mockBadges = { government: new Set<number>([3]), business: new Set<number>([2]), pref: new Map<number, SocialBadge>() };

export function badgesOf(p: SocialProfile): SocialBadge[] {
  const list: SocialBadge[] = [];
  if (mockBadges.government.has(p.id)) list.push("government");
  if (mockBadges.business.has(p.id)) list.push("business");
  if (p.verified) list.push("verified");
  if (p.premium) list.push("premium");
  return list;
}

const badgeFields = (p: SocialProfile) => {
  const badges = badgesOf(p);
  const pref = mockBadges.pref.get(p.id);
  return { badges, badge: pref && badges.includes(pref) ? pref : (badges[0] ?? null) };
};

export const summary = (p: SocialProfile): SocialProfileSummary => ({ id: p.id, handle: p.handle, displayName: p.displayName, avatarUrl: p.avatarUrl, verified: p.verified, premium: p.premium, ...badgeFields(p) });
/** Sign-ins of this phone: the profile it created, the ones it remembers, the passwords (Marlo and Juno have one) and the e-mails (Juno's is a mailbox on this phone). */
export const mockLogins = { limit: 3, owned: new Set<number>([1]), remembered: new Set<number>([1]), passwords: new Map<number, string>([[2, "pier1234"], [4, "nightcity"]]), emails: new Map<number, string>([[2, "marlo.keats@tgi.mail"], [4, "quinn.logistics@tgi.mail"]]) };
export const maskEmail = (email: string) => {
  const [name, domain] = email.split("@");
  return `${name.charAt(0)}***@${domain}`;
};
/** Own profile e-mail fields: the full address for the phone that created it, masked for password logins. */
export const mockEmailFields = (id: number) => {
  const email = mockLogins.emails.get(id);
  return { hasEmail: email !== undefined, email: email === undefined ? null : mockLogins.owned.has(id) ? email : maskEmail(email) };
};
export const mockCanCreate = () => mockLogins.owned.size < mockLogins.limit;
export const mockAccountList = (): SocialLoginAccount[] =>
  [...mockLogins.remembered]
    .map(byId)
    .filter((p): p is SocialProfile => p !== undefined)
    .map((p) => ({ ...summary(p), owned: mockLogins.owned.has(p.id), active: !mock.signedOut && p.id === mock.ownId }))
    .sort((a, b) => Number(b.active) - Number(a.active));
export const withViewer = (p: SocialProfile): SocialProfile => ({ ...p, ...badgeFields(p), badgePref: p.id === mock.ownId ? (mockBadges.pref.get(p.id) ?? null) : undefined, mine: p.id === mock.ownId, viewer: p.id === mock.ownId ? undefined : { following: mock.following.has(p.id), followedBy: p.id !== 3 && p.id !== 5, blocked: mock.blocked.has(p.id), blockedBy: false } });

type NewPost = Pick<MockPost, "kind" | "authorId"> & Partial<Pick<MockPost, "body" | "media" | "parentId" | "quoteId" | "poll">>;

export function addPost(input: NewPost): MockPost {
  const post: MockPost = { body: null, media: [], parentId: null, quoteId: null, poll: null, ...input, id: mock.nextPostId++, createdAt: Date.now(), counts: { likes: 0, replies: 0, reposts: 0, quotes: 0, views: 0, bookmarks: 0 }, liked: false, bookmarked: false, deleted: false };
  posts.push(post);
  const target = post.parentId ?? post.quoteId;
  const ref = target === null ? undefined : livePost(target);
  if (ref && post.kind === "reply") ref.counts.replies += 1;
  if (ref && post.kind === "quote") ref.counts.quotes += 1;
  if (ref && post.kind === "repost") ref.counts.reposts += 1;
  return post;
}

export function addNotif(kind: MockNotif["kind"], actorId: number, postId: number | null, seen = false): MockNotif {
  const item: MockNotif = { id: mock.nextNotifId++, kind, actorId, postId, seen, createdAt: Date.now() };
  notifs.push(item);
  return item;
}

export function pollPayload(poll: MockPoll): SocialPoll {
  const total = poll.votes.reduce((a, b) => a + b, 0);
  return { options: poll.options.map((text, i) => ({ text, votes: poll.votes[i] ?? 0 })), total, endsAt: poll.endsAt, ended: poll.endsAt <= Date.now(), myVote: poll.myVote };
}

export const ownRepostOf = (id: number) => posts.find((r) => r.kind === "repost" && r.quoteId === id && r.authorId === mock.ownId && !r.deleted);

export function toPayload(p: MockPost, nested = false): SocialPost {
  const parent = p.parentId === null ? undefined : livePost(p.parentId);
  const quoted = p.quoteId === null || nested ? undefined : livePost(p.quoteId);
  return {
    id: p.id,
    kind: p.kind,
    author: summary(byId(p.authorId)!),
    body: p.body,
    media: [...p.media],
    createdAt: p.createdAt,
    editedAt: p.editedAt ?? null,
    editCount: p.editCount ?? 0,
    parentId: p.parentId,
    quote: quoted ? toPayload(quoted, true) : null,
    replyTo: p.kind === "reply" && p.parentId !== null ? { id: p.parentId, handle: parent ? (byId(parent.authorId)?.handle ?? "") : "" } : null,
    poll: p.poll ? pollPayload(p.poll) : null,
    counts: { ...p.counts },
    viewer: { liked: p.liked, reposted: ownRepostOf(p.id) !== undefined, bookmarked: p.bookmarked },
    mentions: profiles.filter((x) => p.body?.includes(`@${x.handle}`)).map(summary),
  };
}

export function notifPayload(n: MockNotif): SocialNotification {
  const post = n.postId === null ? undefined : livePost(n.postId);
  return { id: n.id, kind: n.kind, actor: summary(byId(n.actorId)!), post: post ? toPayload(post) : null, createdAt: n.createdAt, seen: n.seen };
}

/** Newest first, rows with `id < before`. */
export function pageBefore<T extends { id: number }>(rows: T[], before: number | undefined, size: number): SocialPage<T> {
  const list = [...rows].sort((a, b) => b.id - a.id).filter((r) => before === undefined || r.id < before);
  return { items: list.slice(0, size), hasMore: list.length > size };
}

/** Oldest first, rows with `id > after`. */
export function pageAfter<T extends { id: number }>(rows: T[], after: number | undefined, size: number): SocialPage<T> {
  const list = [...rows].sort((a, b) => a.id - b.id).filter((r) => after === undefined || r.id > after);
  return { items: list.slice(0, size), hasMore: list.length > size };
}

// Seed rows only exist in the browser mock (dev / website demo)
if (__PHONE_MOCK__) {
  const img = (seed: string, size = "") => mockPhoto(`kiwitter-${seed}${size}`);

  addPost({ kind: "post", authorId: 1, body: "Sunset over #vinewood never gets old", media: [img("p1")] });
  addPost({ kind: "reply", authorId: 2, parentId: 1, body: "That sky is unreal, where was this?" });
  addPost({ kind: "reply", authorId: 3, parentId: 1, body: "Vinewood hills at golden hour hits different" });
  addPost({ kind: "reply", authorId: 1, parentId: 1, body: "Top of the hill past the observatory @marlo_k" });
  addPost({ kind: "post", authorId: 2, body: "Who left a Blista at the pier with the engine running? @nova_drift" });
  addPost({ kind: "post", authorId: 1, body: "New wheels, same me. #cars #tuning", media: [img("p3a"), img("p3b")] });
  addPost({ kind: "post", authorId: 2, body: "Shop is open till midnight tonight" });
  addPost({ kind: "post", authorId: 3, body: "Best spot for tonight's car meet? #cars", poll: { options: ["Pier parking", "Sandy Shores airfield", "Vinewood bowl"], votes: [4, 7, 2], endsAt: now + 5 * 60 * MIN, myVote: null } });
  addPost({ kind: "post", authorId: 1, body: "Coffee first, then the rest of the city" });
  addPost({ kind: "reply", authorId: 2, parentId: 7, body: "Replying to myself because nobody else will" });
  addPost({ kind: "post", authorId: 2, body: "Rain in Del Perro again. #weather", media: [img("p6")] });
  addPost({ kind: "post", authorId: 1, body: "Thanks @marlo_k for fixing the brakes, you are a legend" });
  addPost({ kind: "repost", authorId: 2, quoteId: 1 });
  addPost({ kind: "quote", authorId: 3, quoteId: 6, body: "Clean build, what wheels are those?" });
  addPost({ kind: "post", authorId: 2, body: "Engine swap or turbo first?", poll: { options: ["Engine swap", "Turbo"], votes: [9, 12], endsAt: now - 60 * MIN, myVote: 1 } });
  addPost({ kind: "post", authorId: 2, body: "Three photos from the car meet #cars", media: [img("p8a"), img("p8b"), img("p8c")] });
  addPost({ kind: "post", authorId: 1, body: "Long day. Short post." });
  addPost({ kind: "post", authorId: 2, body: "Four angles of the same engine #tuning", media: [img("p10a", "400"), img("p10b", "400"), img("p10c", "400"), img("p10d", "400")] });
  addPost({ kind: "post", authorId: 3, body: "Anyone up for a drive to Sandy Shores?" });

  posts.forEach((p, i) => {
    p.createdAt = now - (posts.length - i) * 37 * MIN;
    p.counts.likes += 3 * i + 1;
    p.counts.views = 40 * (i + 1);
    p.liked = i % 3 === 0;
    p.bookmarked = p.id === 5 || p.id === 16;
    p.counts.bookmarks += p.bookmarked ? 1 : 0;
  });

  addNotif("mention", 2, 5, true);
  addNotif("repost", 2, 1, true);
  addNotif("follow", 3, null);
  addNotif("reply", 2, 2);
  addNotif("like", 3, 1);
  notifs.forEach((n, i) => {
    n.createdAt = now - (notifs.length - i) * 23 * MIN;
  });
}
