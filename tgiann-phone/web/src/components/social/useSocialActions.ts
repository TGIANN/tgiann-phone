import { useMemo } from "react";
import { useStore } from "react-redux";
import { useAppDispatch } from "@/app/hooks";
import type { RootState } from "@/app/store";
import { applySocialDelta, clearComposer, isFollowing, setBlock, setComposer, setFollowItem, setFollowing, setPoll, setProfile, setReaction } from "@/store/socialSlice";
import { votedPoll } from "@/store/socialReactions";
import type { SocialCreateInput, SocialPost, SocialPostAction, SocialProfileSummary, SocialReportKind, SocialReportReason } from "@/types/social";
import { useSocial } from "@/components/social/SocialContext";

/** Post interactions of the current social app: optimistic store update first, rollback when the server says no.
 *  Reads the store lazily, so every card can call it without subscribing to the app state. */
export function useSocialActions() {
  const dispatch = useAppDispatch();
  const store = useStore<RootState>();
  const { app, api, onToast } = useSocial();

  return useMemo(() => {
    const state = () => store.getState().social.apps[app];

    const like = async (post: SocialPost) => {
      const on = !post.viewer.liked;
      dispatch(setReaction({ app, id: post.id, kind: "like", on }));
      const res = await api.like(post.id, on).catch(() => undefined);
      if (res?.ok) dispatch(setReaction({ app, id: post.id, kind: "like", on: res.liked ?? on, count: res.likesCount }));
      else dispatch(setReaction({ app, id: post.id, kind: "like", on: !on, count: post.counts.likes }));
      if (!res?.ok || res.message) onToast(res);
    };

    const bookmark = async (post: SocialPost) => {
      const on = !post.viewer.bookmarked;
      dispatch(setReaction({ app, id: post.id, kind: "bookmark", on }));
      const res = await api.bookmark(post.id, on).catch(() => undefined);
      if (res?.ok) {
        dispatch(setReaction({ app, id: post.id, kind: "bookmark", on: res.bookmarked ?? on }));
        onToast({ ...res, message: res.message ?? (on ? "UI_SOCIAL_MSG_BOOKMARKED" : "UI_SOCIAL_MSG_UNBOOKMARKED") });
      } else {
        dispatch(setReaction({ app, id: post.id, kind: "bookmark", on: !on, count: post.counts.bookmarks }));
        onToast(res);
      }
    };

    const repost = async (post: SocialPost) => {
      const on = !post.viewer.reposted;
      dispatch(setReaction({ app, id: post.id, kind: "repost", on }));
      const res = await api.repost(post.id).catch(() => undefined);
      if (res?.ok) {
        const reposted = res.reposted ?? on;
        dispatch(setReaction({ app, id: post.id, kind: "repost", on: reposted, count: res.repostsCount }));
        onToast({ ...res, message: res.message ?? (reposted ? "UI_SOCIAL_MSG_REPOSTED" : "UI_SOCIAL_MSG_REPOST_UNDONE") });
      } else {
        dispatch(setReaction({ app, id: post.id, kind: "repost", on: !on, count: post.counts.reposts }));
        onToast(res);
      }
    };

    const vote = async (post: SocialPost, choice: number) => {
      const before = post.poll;
      if (!before || before.ended || (before.myVote ?? null) !== null) return;
      dispatch(setPoll({ app, id: post.id, poll: votedPoll(before, choice) }));
      const res = await api.vote(post.id, choice).catch(() => undefined);
      if (res?.ok && res.poll) dispatch(setPoll({ app, id: post.id, poll: { ...res.poll, myVote: res.poll.myVote ?? choice } }));
      else if (!res?.ok) dispatch(setPoll({ app, id: post.id, poll: { ...before, myVote: null } }));
      onToast(res);
    };

    const reply = (post: SocialPost) => dispatch(setComposer({ app, open: true, replyTo: post.id, quoteId: null, poll: null }));
    const quote = (post: SocialPost) => dispatch(setComposer({ app, open: true, quoteId: post.id, replyTo: null }));

    /** Follow toggle from a post menu or row; `following` = current state. */
    const follow = async (profile: SocialProfileSummary, following: boolean) => {
      const known = state()?.profiles[profile.id];
      const res = await api.follow(profile.id, !following).catch(() => undefined);
      if (res?.ok) dispatch(setFollowing({ app, id: profile.id, following: res.following ?? !following, followersCount: res.followersCount ?? known?.followersCount ?? 0 }));
      if (!res?.ok || res.message) onToast(res);
      if (res?.ok && !known) {
        const full = await api.profile(profile.id).catch(() => undefined);
        if (full?.ok && full.profile) dispatch(setProfile({ app, profile: full.profile }));
      }
    };

    /** Composer submit: sends the draft, merges the new post, clears the draft. Resolves `ok`. */
    const createPost = async (input: SocialCreateInput) => {
      const res = await api.createPost(input).catch(() => undefined);
      const ok = onToast(res);
      if (ok && res?.post) {
        dispatch(applySocialDelta({ app, delta: { type: "post", post: res.post } }));
        dispatch(clearComposer(app));
      }
      return ok;
    };

    /** Follow toggle of a list row (followers, suggestions): optimistic, rolled back on failure. Resolves `ok`. */
    const followItem = async (id: number, on: boolean) => {
      const current = state();
      const was = current ? isFollowing(current, id, !on) : !on;
      dispatch(setFollowItem({ app, id, following: on }));
      const res = await api.follow(id, on).catch(() => undefined);
      if (res?.ok) dispatch(setFollowItem({ app, id, following: res.following ?? on, followersCount: res.followersCount }));
      else dispatch(setFollowItem({ app, id, following: was }));
      if (!res?.ok || res.message) onToast(res);
      return res?.ok === true;
    };

    /** Block (`on`) or unblock: optimistic, rolled back on failure. Resolves `ok`. */
    const block = async (profile: SocialProfileSummary, on: boolean) => {
      const known = state()?.profiles[profile.id];
      const summary: SocialProfileSummary = { id: profile.id, handle: profile.handle, displayName: profile.displayName, avatarUrl: profile.avatarUrl, verified: profile.verified, premium: profile.premium, badges: profile.badges, badge: profile.badge };
      dispatch(setBlock({ app, id: profile.id, on, profile: summary }));
      const res = await api.block(profile.id, on).catch(() => undefined);
      if (!res?.ok) {
        dispatch(setBlock({ app, id: profile.id, on: !on, profile: summary }));
        if (known) dispatch(setProfile({ app, profile: known }));
      }
      onToast(res?.ok ? { ...res, message: res.message ?? (on ? "UI_SOCIAL_MSG_BLOCKED_OK" : "UI_SOCIAL_MSG_UNBLOCKED") } : res);
      return res?.ok === true;
    };

    /** Sends a report and toasts the answer. Resolves `ok`. */
    const report = async (kind: SocialReportKind, id: number, reason: SocialReportReason, note?: string) => {
      const res = await api.report(kind, id, reason, note?.trim() || undefined).catch(() => undefined);
      return onToast(res?.ok ? { ...res, message: res.message ?? "UI_SOCIAL_MSG_REPORTED" } : res);
    };

    const onAction = (kind: SocialPostAction, post: SocialPost) => {
      if (kind === "like") void like(post);
      else if (kind === "bookmark") void bookmark(post);
      else if (kind === "repost") void repost(post);
      else if (kind === "reply") reply(post);
      else if (kind === "quote") quote(post);
    };

    return { like, bookmark, repost, vote, reply, quote, follow, followItem, block, report, createPost, onAction };
  }, [app, api, onToast, dispatch, store]);
}
