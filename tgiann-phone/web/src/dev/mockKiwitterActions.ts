import { MOCK_PAGE, addNotif, addPost, livePost, mock, notifPayload, notifs, ownRepostOf, pageBefore, pollPayload, posts, toPayload } from "@/dev/mockKiwitterStore";

/** Kiwitter interactions (reactions, polls, views, notifications) + dev-panel helpers that fake server pushes. */
const missing = { ok: false, error: "UI_SOCIAL_MSG_NOT_FOUND" };

export function mockKiwitterRepost(id: number) {
  const post = livePost(id);
  if (!post || mock.ownId === null) return missing;
  const existing = ownRepostOf(id);
  if (existing) {
    existing.deleted = true;
    post.counts.reposts -= 1;
    return { ok: true, reposted: false, repostsCount: post.counts.reposts };
  }
  addPost({ kind: "repost", authorId: mock.ownId, quoteId: id });
  return { ok: true, reposted: true, repostsCount: post.counts.reposts };
}

export function mockKiwitterLike(id: number, on: boolean) {
  const post = livePost(id);
  if (!post) return missing;
  if (post.liked !== on) post.counts.likes += on ? 1 : -1;
  post.liked = on;
  return { ok: true, liked: on, likesCount: post.counts.likes };
}

export function mockKiwitterBookmark(id: number, on: boolean) {
  const post = livePost(id);
  if (!post) return missing;
  if (post.bookmarked !== on) post.counts.bookmarks += on ? 1 : -1;
  post.bookmarked = on;
  return { ok: true, bookmarked: on };
}

export function mockKiwitterBookmarks(before?: number) {
  const page = pageBefore(
    posts.filter((p) => p.bookmarked && !p.deleted),
    before,
    MOCK_PAGE.bookmarks
  );
  return { ok: true, items: page.items.map((p) => toPayload(p)), hasMore: page.hasMore };
}

export function mockKiwitterVote(id: number, choice: number) {
  const post = livePost(id);
  if (!post?.poll) return missing;
  if (post.poll.endsAt <= Date.now()) return { ok: false, error: "UI_SOCIAL_MSG_POLL_ENDED" };
  if (post.poll.myVote === null && choice >= 0 && choice < post.poll.options.length) {
    post.poll.votes[choice] += 1;
    post.poll.myVote = choice;
  }
  return { ok: true, poll: pollPayload(post.poll) };
}

export function mockKiwitterViewed(ids: number[]) {
  for (const id of ids.slice(0, 50)) {
    const post = livePost(id);
    if (!post || post.authorId === mock.ownId || mock.viewed.has(id)) continue;
    mock.viewed.add(id);
    post.counts.views += 1;
  }
  return { ok: true };
}

const unread = () => notifs.filter((n) => !n.seen).length;

export function mockKiwitterNotifications(before?: number) {
  const page = pageBefore(notifs, before, MOCK_PAGE.notifications);
  return { ok: true, items: page.items.map(notifPayload), hasMore: page.hasMore, unread: unread() };
}

export function mockKiwitterNotificationsSeen() {
  notifs.forEach((n) => {
    n.seen = true;
  });
  return { ok: true };
}

const SECOND_PROFILE = 2;
const STRANGER = 3;
let devCounter = 0;

/** Dev: a post by the followed mock profile, as the server would push it to followers. */
export function mockKiwitterIncomingPost() {
  devCounter += 1;
  return toPayload(addPost({ kind: "post", authorId: SECOND_PROFILE, body: `Fresh from the garage, part ${devCounter} #cars` }));
}

/** Dev: a post by someone the viewer does not follow; only its id reaches the phone. */
export function mockKiwitterFeedHintId() {
  devCounter += 1;
  return addPost({ kind: "post", authorId: STRANGER, body: `Meet update ${devCounter}: bring snacks` }).id;
}

const NOTIF_CYCLE = ["like", "reply", "follow", "repost", "mention", "quote"] as const;

/** Dev: a new notification for the viewer (kinds cycle), with the unread total. */
export function mockKiwitterIncomingNotif() {
  const kind = NOTIF_CYCLE[devCounter++ % NOTIF_CYCLE.length];
  const ownPost = posts.find((p) => p.authorId === mock.ownId && !p.deleted && p.kind === "post");
  let postId: number | null = ownPost?.id ?? null;
  if (ownPost && (kind === "reply" || kind === "quote" || kind === "mention")) {
    const body = kind === "mention" ? "Ping @nova_drift, see you at the meet" : "Count me in";
    postId = addPost({ kind: kind === "mention" ? "post" : kind, authorId: SECOND_PROFILE, body, parentId: kind === "reply" ? ownPost.id : null, quoteId: kind === "quote" ? ownPost.id : null }).id;
  }
  const item = addNotif(kind, kind === "follow" ? STRANGER : SECOND_PROFILE, kind === "follow" ? null : postId);
  return { item: notifPayload(item), unread: unread() };
}
