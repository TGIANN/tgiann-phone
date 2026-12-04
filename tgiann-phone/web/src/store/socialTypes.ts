import type { SocialBan, SocialExplore, SocialFeedMode, SocialFollowItem, SocialFollowMode, SocialLimits, SocialLoginAccount, SocialNotification, SocialPage, SocialPollDraft, SocialPost, SocialBadgeFeatureMap, SocialPlanConfigs, SocialProfile, SocialProfileSummary } from "@/types/social";

export interface SocialFeedState {
  items: SocialPost[];
  hasMore: boolean;
  /** First page (re)fetch in flight. */
  loading: boolean;
  /** First page arrived at least once. */
  fetched: boolean;
  /** Full posts of other authors buffered by deltas until the "new posts" pill is pressed (newest first). */
  pending: SocialPost[];
  /** feedHint deltas: posts that only a page 0 refetch can bring. */
  hintCount: number;
  /** Set by showPendingPosts when hints were counted: page 0 must be refetched. */
  needsRefresh: boolean;
}

/** Composer draft kept in the store so it survives the camera round trip remounting the app. */
export interface SocialComposerState {
  open: boolean;
  body: string;
  media: string[];
  /** Reply mode: parent post id. */
  replyTo: number | null;
  /** Quote mode: quoted post id. */
  quoteId: number | null;
  poll: SocialPollDraft | null;
  /** Edit mode: id of the own post being edited (body only). */
  editId: number | null;
}

export interface SocialNotificationsState extends SocialPage<SocialNotification> {
  fetched: boolean;
  unread: number;
}

export interface SocialPostSearchState extends SocialPage<SocialPost> {
  /** Query the rows belong to. */
  query: string;
  loading: boolean;
}

export interface SocialHashtagState extends SocialPage<SocialPost> {
  /** Live posts carrying the tag. */
  count: number;
}

/** Social state of one app (kiwitter...), keyed by app id. */
export interface SocialAppState {
  loaded: boolean;
  profile: SocialProfile | null;
  limits: SocialLimits | null;
  /** Plan offers (premium, verified) from the snapshot, null when the app has none. */
  plans: SocialPlanConfigs | null;
  /** What every badge unlocks (edit window, post length, images, reply highlight). */
  features: SocialBadgeFeatureMap | null;
  /** Own account suspension: the app shows only the ban screen. */
  banned: SocialBan | null;
  /** Signed out of the app: only the sign-in screen with the remembered accounts. */
  signedOut: boolean;
  /** Profiles remembered on this phone (switcher and sign-in list). */
  accounts: SocialLoginAccount[];
  /** This phone account may create another profile (it owns fewer than `profileLimit`). */
  canCreate: boolean;
  /** Most profiles one phone account may create, 0 when unknown. */
  profileLimit: number;
  /** The signed-in profile was created on this phone. */
  owned: boolean;
  /** Lang key shown on the sign-in screen after a forced sign out, cleared by the next sign in. */
  notice: string | null;
  feeds: Record<SocialFeedMode, SocialFeedState>;
  posts: Record<number, SocialPost>;
  profiles: Record<number, SocialProfile>;
  profilePosts: Record<number, SocialPage<SocialPost>>;
  /** Reply pages by parent id, oldest first. */
  replies: Record<number, SocialPage<SocialPost>>;
  bookmarks: SocialPage<SocialPost> & { fetched: boolean };
  notifications: SocialNotificationsState;
  composer: SocialComposerState;
  explore: SocialExplore | null;
  postSearch: SocialPostSearchState;
  /** By lowercased tag (no `#`). */
  hashtags: Record<string, SocialHashtagState>;
  /** By `followsKey(mode, id)`. */
  follows: Record<string, SocialPage<SocialFollowItem>>;
  /** Viewer's block list, null until fetched. */
  blocked: SocialProfileSummary[] | null;
  /** Chat address names (`kiwitter:<id>`), keyed by profile id. */
  addressNames: Record<number, SocialProfileSummary>;
  /** Latest known "viewer follows id" flags from any source (rows without a full profile read it). */
  followFlags: Record<number, boolean>;
  /** Online DM partners by profile id (snapshot seed + presence deltas). */
  online: Record<number, true>;
}

export interface SocialState {
  apps: Record<string, SocialAppState>;
}

export type WithApp<T> = T & { app: string };

/** `kiwitterData` / `kiwitterSignIn` answer as stored by setSocialData. */
export interface SocialSnapshotPayload {
  profile: SocialProfile | null;
  limits: SocialLimits | null;
  feed?: SocialPage<SocialPost>;
  unread?: number;
  plans?: SocialPlanConfigs | null;
  features?: SocialBadgeFeatureMap | null;
  banned?: SocialBan | null;
  signedOut?: boolean;
  accounts?: SocialLoginAccount[];
  canCreate?: boolean;
  profileLimit?: number;
  owned?: boolean;
  online?: number[];
}

export const emptyFeed = (): SocialFeedState => ({ items: [], hasMore: false, loading: false, fetched: false, pending: [], hintCount: 0, needsRefresh: false });
export const emptyComposer = (): SocialComposerState => ({ open: false, body: "", media: [], replyTo: null, quoteId: null, poll: null, editId: null });
export const emptyApp = (): SocialAppState => ({
  loaded: false,
  profile: null,
  limits: null,
  plans: null,
  features: null,
  banned: null,
  signedOut: false,
  accounts: [],
  canCreate: false,
  profileLimit: 0,
  owned: false,
  notice: null,
  feeds: { foryou: emptyFeed(), following: emptyFeed() },
  posts: {},
  profiles: {},
  profilePosts: {},
  replies: {},
  bookmarks: { items: [], hasMore: false, fetched: false },
  notifications: { items: [], hasMore: false, fetched: false, unread: 0 },
  composer: emptyComposer(),
  explore: null,
  postSearch: { query: "", items: [], hasMore: false, loading: false },
  hashtags: {},
  follows: {},
  blocked: null,
  addressNames: {},
  followFlags: {},
  online: {},
});

export const followsKey = (mode: SocialFollowMode, id: number) => `${mode}:${id}`;

export const EMPTY_SOCIAL_APP: SocialAppState = emptyApp();

export const appOf = (s: SocialState, app: string): SocialAppState => {
  if (!s.apps[app]) s.apps[app] = emptyApp();
  return s.apps[app];
};
