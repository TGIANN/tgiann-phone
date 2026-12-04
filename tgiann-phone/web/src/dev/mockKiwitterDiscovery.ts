import type { SocialFollowMode, SocialReportKind } from "@/types/social";
import { MOCK_PAGE, byId, livePost, mock, pageBefore, posts, profiles, summary, toPayload, type MockPost } from "@/dev/mockKiwitterStore";

/** Kiwitter discovery, follow lists, blocks and reports for browser mode. */
const HASHTAG = /#([a-z0-9_]{1,40})/gi;
const visible = (p: MockPost) => !p.deleted && !mock.blocked.has(p.authorId);
const tagsOf = (p: MockPost) => [...(p.body ?? "").matchAll(HASHTAG)].map((m) => m[1].toLowerCase());
const others = (id: number) => profiles.filter((p) => p.id !== id && p.id !== mock.ownId && !mock.blocked.has(p.id));

function postPage(rows: MockPost[], before?: number) {
  const page = pageBefore(rows, before, MOCK_PAGE.feed);
  return { ok: true, items: page.items.map((p) => toPayload(p)), hasMore: page.hasMore };
}

export function mockKiwitterSearchPosts(query: string, before?: number) {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return { ok: false, error: "UI_SOCIAL_MSG_SEARCH_SHORT" };
  if (q.startsWith("#")) return mockKiwitterHashtag(q.slice(1), before);
  return postPage(posts.filter((p) => visible(p) && p.kind !== "repost" && (p.body ?? "").toLowerCase().includes(q)), before);
}

export function mockKiwitterHashtag(tag: string, before?: number) {
  const t = tag.toLowerCase();
  const rows = posts.filter((p) => visible(p) && p.kind !== "repost" && tagsOf(p).includes(t));
  return { ...postPage(rows, before), count: rows.length };
}

export function mockKiwitterExplore() {
  const counts = new Map<string, number>();
  for (const p of posts) if (visible(p)) for (const tag of new Set(tagsOf(p))) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  const trends = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([tag, count]) => ({ tag, count }));
  const suggestions = others(-1)
    .filter((p) => !mock.following.has(p.id))
    .sort((a, b) => b.followersCount - a.followersCount)
    .map(summary);
  return { ok: true, trends, suggestions };
}

function followPage(mode: SocialFollowMode, id: number) {
  const list = id === mock.ownId ? (mode === "following" ? profiles.filter((p) => mock.following.has(p.id)) : others(id).filter((p) => p.id !== 3)) : others(id).slice(0, mode === "following" ? 2 : 3);
  return { ok: true, items: list.map((p) => ({ ...summary(p), following: mock.following.has(p.id) })), hasMore: false };
}

export const mockKiwitterFollowers = (id: number) => followPage("followers", id);
export const mockKiwitterFollowing = (id: number) => followPage("following", id);

export function mockKiwitterProfiles(ids: number[]) {
  return { ok: true, items: ids.slice(0, 50).map(byId).filter((p) => p !== undefined).map(summary) };
}

export function mockKiwitterBlock(id: number, on: boolean) {
  const p = byId(id);
  if (!p || id === mock.ownId) return { ok: false, error: "UI_SOCIAL_MSG_NOT_FOUND" };
  if (on) {
    mock.blocked.add(id);
    if (mock.following.delete(id)) p.followersCount -= 1;
  } else {
    mock.blocked.delete(id);
  }
  return { ok: true, blocked: on, message: on ? "UI_SOCIAL_MSG_BLOCKED_OK" : "UI_SOCIAL_MSG_UNBLOCKED" };
}

export function mockKiwitterBlocked() {
  return { ok: true, items: profiles.filter((p) => mock.blocked.has(p.id)).map(summary) };
}

export function mockKiwitterReport(kind: SocialReportKind, id: number) {
  if (kind === "post" && !livePost(id)) return { ok: false, error: "UI_SOCIAL_MSG_NOT_FOUND" };
  const key = `${kind}:${id}`;
  if (mock.reported.has(key)) return { ok: true, message: "UI_SOCIAL_MSG_REPORTED_ALREADY" };
  mock.reported.add(key);
  return { ok: true, message: "UI_SOCIAL_MSG_REPORTED" };
}
