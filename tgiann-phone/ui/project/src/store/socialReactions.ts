import { current, isDraft } from "@reduxjs/toolkit";
import type { SocialPoll, SocialPost, SocialReactionKind } from "@/types/social";
import type { SocialAppState } from "@/store/socialTypes";
import { eachCopy } from "@/store/socialMerge";

const FLAG = { like: "liked", bookmark: "bookmarked", repost: "reposted" } as const;
const COUNT = { like: "likes", bookmark: "bookmarks", repost: "reposts" } as const;

/** Flips the viewer flag on every copy; `count` sets the counter, else it moves by one when the flag changed. */
export const applyReaction = (a: SocialAppState, id: number, kind: SocialReactionKind, on: boolean, count?: number) => {
  const copies: SocialPost[] = [];
  eachCopy(a, id, (post) => {
    const changed = post.viewer[FLAG[kind]] !== on;
    post.viewer[FLAG[kind]] = on;
    if (count !== undefined) post.counts[COUNT[kind]] = count;
    else if (changed) post.counts[COUNT[kind]] = Math.max(0, post.counts[COUNT[kind]] + (on ? 1 : -1));
    copies.push(post);
  });
  const sample = copies[0];
  if (kind === "bookmark" && on && sample && a.bookmarks.fetched && !a.bookmarks.items.some((p) => p.id === id)) {
    a.bookmarks.items.unshift(isDraft(sample) ? current(sample) : sample);
  }
};

/** Stores poll totals on every copy; a payload without `myVote` keeps the local vote. */
export const applyPoll = (a: SocialAppState, id: number, poll: SocialPoll) => {
  eachCopy(a, id, (post) => {
    post.poll = { ...poll, myVote: poll.myVote !== undefined ? poll.myVote : (post.poll?.myVote ?? null) };
  });
};

/** Optimistic vote: one more vote on `choice`, marked as the viewer's. */
export const votedPoll = (poll: SocialPoll, choice: number): SocialPoll => ({
  ...poll,
  options: poll.options.map((o, i) => (i === choice ? { ...o, votes: o.votes + 1 } : o)),
  total: poll.total + 1,
  myVote: choice,
});
