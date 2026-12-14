import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { merge, prependPost, removeEverywhere, replaceEverywhere, storeProfile } from "@/store/socialMerge";
import { applyDelta, applySnapshot } from "@/store/socialDelta";
import { applyPoll, applyReaction } from "@/store/socialReactions";
import { applyFollow } from "@/store/socialFollowSync";
import { discoveryReducers } from "@/store/socialDiscovery";
import { appOf, emptyApp, emptyComposer, type SocialComposerState, type SocialSnapshotPayload, type SocialState, type WithApp } from "@/store/socialTypes";
import type { SocialDelta, SocialFeedMode, SocialNotification, SocialLoginAccount, SocialPage, SocialPoll, SocialPost, SocialPlan, SocialPlanConfig, SocialPlanConfigs, SocialProfile, SocialReactionKind } from "@/types/social";

export { EMPTY_SOCIAL_APP, followsKey } from "@/store/socialTypes";
export { isFollowing } from "@/store/socialFollowSync";
export type { SocialAppState, SocialComposerState, SocialFeedState, SocialHashtagState, SocialNotificationsState, SocialPostSearchState, SocialState, WithApp } from "@/store/socialTypes";

const initialState: SocialState = { apps: {} };

type FeedPage = WithApp<{ mode: SocialFeedMode } & SocialPage<SocialPost>>;
type IdPage = WithApp<{ id: number } & SocialPage<SocialPost>>;
type NotifPage = WithApp<SocialPage<SocialNotification> & { unread?: number }>;

const slice = createSlice({
  name: "social",
  initialState,
  reducers: {
    setSocialData: (s, a: PayloadAction<WithApp<SocialSnapshotPayload>>) => {
      applySnapshot(appOf(s, a.payload.app), a.payload);
    },
    setSocialAccounts: (s, a: PayloadAction<WithApp<{ accounts: SocialLoginAccount[] }>>) => {
      appOf(s, a.payload.app).accounts = a.payload.accounts;
    },
    setSocialPlans: (s, a: PayloadAction<WithApp<{ plans: SocialPlanConfigs | null }>>) => {
      appOf(s, a.payload.app).plans = a.payload.plans;
    },
    setSocialPlan: (s, a: PayloadAction<WithApp<{ plan: SocialPlan; config: SocialPlanConfig }>>) => {
      const app = appOf(s, a.payload.app);
      app.plans = { ...app.plans, [a.payload.plan]: a.payload.config };
    },
    setFeedLoading: (s, a: PayloadAction<WithApp<{ mode: SocialFeedMode; loading: boolean }>>) => {
      appOf(s, a.payload.app).feeds[a.payload.mode].loading = a.payload.loading;
    },
    /** Page 0: rows replaced, buffered posts that page 0 now carries dropped. */
    setFeed: (s, a: PayloadAction<FeedPage>) => {
      const feed = appOf(s, a.payload.app).feeds[a.payload.mode];
      const ids = new Set(a.payload.items.map((p) => p.id));
      feed.items = a.payload.items;
      feed.hasMore = a.payload.hasMore;
      feed.loading = false;
      feed.fetched = true;
      feed.needsRefresh = false;
      feed.pending = feed.pending.filter((p) => !ids.has(p.id));
    },
    appendFeed: (s, a: PayloadAction<FeedPage>) => {
      const feed = appOf(s, a.payload.app).feeds[a.payload.mode];
      feed.items = merge(feed.items, a.payload.items);
      feed.hasMore = a.payload.hasMore;
    },
    /** "New posts" pill: buffered posts go on top; hints mean page 0 must be refetched. */
    showPendingPosts: (s, a: PayloadAction<WithApp<{ mode: SocialFeedMode }>>) => {
      const feed = appOf(s, a.payload.app).feeds[a.payload.mode];
      feed.items = merge(feed.pending, feed.items);
      feed.needsRefresh = feed.hintCount > 0;
      feed.pending = [];
      feed.hintCount = 0;
    },
    /** Stores a post and refreshes its copies; `prepend` also puts it on top of the loaded feeds. */
    upsertPost: (s, a: PayloadAction<WithApp<{ post: SocialPost; prepend?: boolean }>>) => {
      const app = appOf(s, a.payload.app);
      app.posts[a.payload.post.id] = a.payload.post;
      replaceEverywhere(app, a.payload.post);
      if (a.payload.prepend) prependPost(app, a.payload.post);
    },
    removePost: (s, a: PayloadAction<WithApp<{ id: number }>>) => {
      removeEverywhere(appOf(s, a.payload.app), a.payload.id);
    },
    /** `own` marks the viewer's own profile (onboarding, settings save). */
    setProfile: (s, a: PayloadAction<WithApp<{ profile: SocialProfile; own?: boolean }>>) => {
      storeProfile(appOf(s, a.payload.app), a.payload.profile, a.payload.own);
    },
    /** kiwitterFollow answer: viewer flag + follower count of the target, own following count, following feed goes stale. */
    setFollowing: (s, a: PayloadAction<WithApp<{ id: number; following: boolean; followersCount: number }>>) => {
      applyFollow(appOf(s, a.payload.app), a.payload.id, a.payload.following, a.payload.followersCount);
    },
    setProfilePosts: (s, a: PayloadAction<IdPage>) => {
      appOf(s, a.payload.app).profilePosts[a.payload.id] = { items: a.payload.items, hasMore: a.payload.hasMore };
    },
    appendProfilePosts: (s, a: PayloadAction<IdPage>) => {
      const app = appOf(s, a.payload.app);
      const page = app.profilePosts[a.payload.id] ?? { items: [], hasMore: false };
      app.profilePosts[a.payload.id] = { items: merge(page.items, a.payload.items), hasMore: a.payload.hasMore };
    },
    /** Reply page 0 of parent `id` (oldest first). */
    setReplies: (s, a: PayloadAction<IdPage>) => {
      appOf(s, a.payload.app).replies[a.payload.id] = { items: a.payload.items, hasMore: a.payload.hasMore };
    },
    appendReplies: (s, a: PayloadAction<IdPage>) => {
      const app = appOf(s, a.payload.app);
      const page = app.replies[a.payload.id] ?? { items: [], hasMore: false };
      app.replies[a.payload.id] = { items: merge(page.items, a.payload.items), hasMore: a.payload.hasMore };
    },
    setBookmarks: (s, a: PayloadAction<WithApp<SocialPage<SocialPost>>>) => {
      appOf(s, a.payload.app).bookmarks = { items: a.payload.items, hasMore: a.payload.hasMore, fetched: true };
    },
    appendBookmarks: (s, a: PayloadAction<WithApp<SocialPage<SocialPost>>>) => {
      const bookmarks = appOf(s, a.payload.app).bookmarks;
      bookmarks.items = merge(bookmarks.items, a.payload.items);
      bookmarks.hasMore = a.payload.hasMore;
    },
    setNotifications: (s, a: PayloadAction<NotifPage>) => {
      const n = appOf(s, a.payload.app).notifications;
      n.items = a.payload.items;
      n.hasMore = a.payload.hasMore;
      n.fetched = true;
      if (a.payload.unread !== undefined) n.unread = a.payload.unread;
    },
    appendNotifications: (s, a: PayloadAction<NotifPage>) => {
      const n = appOf(s, a.payload.app).notifications;
      n.items = merge(n.items, a.payload.items);
      n.hasMore = a.payload.hasMore;
      if (a.payload.unread !== undefined) n.unread = a.payload.unread;
    },
    /** Badge goes to 0; the rows keep their unseen tint until the next fetch. */
    markNotificationsSeen: (s, a: PayloadAction<string>) => {
      appOf(s, a.payload).notifications.unread = 0;
    },
    /** Optimistic reaction, its rollback, or the server confirmation (with `count`). */
    setReaction: (s, a: PayloadAction<WithApp<{ id: number; kind: SocialReactionKind; on: boolean; count?: number }>>) => {
      applyReaction(appOf(s, a.payload.app), a.payload.id, a.payload.kind, a.payload.on, a.payload.count);
    },
    setPoll: (s, a: PayloadAction<WithApp<{ id: number; poll: SocialPoll }>>) => {
      applyPoll(appOf(s, a.payload.app), a.payload.id, a.payload.poll);
    },
    /** `unbanned`, `signedOut` and the own `profileDeleted` drop the app state: the next open loads a fresh snapshot. */
    applySocialDelta: (s, a: PayloadAction<WithApp<{ delta: SocialDelta }>>) => {
      const delta = a.payload.delta;
      if (delta.type === "signedOut") s.apps[a.payload.app] = { ...emptyApp(), notice: delta.reason === "password" ? "UI_KIWITTER_SIGNED_OUT_PASSWORD" : null };
      else if (delta.type === "unbanned" || (delta.type === "profileDeleted" && s.apps[a.payload.app]?.profile?.id === delta.id)) delete s.apps[a.payload.app];
      else applyDelta(appOf(s, a.payload.app), delta);
    },
    setComposer: (s, a: PayloadAction<WithApp<Partial<SocialComposerState>>>) => {
      const { app, ...patch } = a.payload;
      Object.assign(appOf(s, app).composer, patch);
    },
    /** Gallery/camera result: attaches (capped at `max`) and reopens the composer. */
    addComposerMedia: (s, a: PayloadAction<WithApp<{ urls: string[]; max: number }>>) => {
      const composer = appOf(s, a.payload.app).composer;
      composer.media = [...composer.media, ...a.payload.urls].slice(0, a.payload.max);
      composer.open = true;
    },
    clearComposer: (s, a: PayloadAction<string>) => {
      appOf(s, a.payload).composer = emptyComposer();
    },
    invalidateSocial: (s, a: PayloadAction<string>) => {
      delete s.apps[a.payload];
    },
    ...discoveryReducers,
  },
});

export const {
  setSocialData,
  setSocialAccounts,
  setSocialPlans,
  setSocialPlan,
  setFeedLoading,
  setFeed,
  appendFeed,
  showPendingPosts,
  upsertPost,
  removePost,
  setProfile,
  setFollowing,
  setProfilePosts,
  appendProfilePosts,
  setReplies,
  appendReplies,
  setBookmarks,
  appendBookmarks,
  setNotifications,
  appendNotifications,
  markNotificationsSeen,
  setReaction,
  setPoll,
  applySocialDelta,
  setComposer,
  addComposerMedia,
  clearComposer,
  invalidateSocial,
  setExplore,
  setPostSearchLoading,
  setPostSearch,
  appendPostSearch,
  setHashtag,
  appendHashtag,
  setFollows,
  appendFollows,
  setFollowItem,
  setBlocked,
  setBlock,
  cacheProfiles,
} = slice.actions;
export default slice.reducer;
