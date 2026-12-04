export type SocialBadge = "government" | "business" | "verified" | "premium";

export interface SocialProfileSummary {
  id: number;
  handle: string;
  displayName: string;
  avatarUrl: string | null;
  verified: boolean;
  premium: boolean;
  /** Held badges, government > business > verified > premium. Lua may send an empty list as {}. */
  badges?: SocialBadge[];
  /** Badge next to the name: the owner's pick while held, else the first. */
  badge?: SocialBadge | null;
}

export interface SocialProfile extends SocialProfileSummary {
  bio: string | null;
  bannerUrl: string | null;
  location: string | null;
  /** Epoch ms. */
  createdAt: number;
  postsCount: number;
  followersCount: number;
  followingCount: number;
  /** `blocked`: the viewer blocked them; `blockedBy`: they blocked the viewer (the payload then carries the summary only). */
  viewer?: {
    following: boolean;
    followedBy: boolean;
    blocked?: boolean;
    blockedBy?: boolean;
  };
  mine?: boolean;
  /** Own profile only: premium subscription state (epoch ms). */
  premiumUntil?: number | null;
  premiumAdmin?: boolean;
  premiumAuto?: boolean;
  premiumSince?: number | null;
  premiumLifetime?: boolean;
  /** Own profile only: verified badge plan state (epoch ms). */
  verifiedAdmin?: boolean;
  verifiedLifetime?: boolean;
  verifiedUntil?: number | null;
  /** Own profile only: badge picked for posts; null / false = automatic. */
  badgePref?: SocialBadge | null | false;
  /** Own profile only: a login password is set. */
  hasPassword?: boolean;
  /** Own profile only: the account e-mail (full for the phone that created it, masked for password logins). */
  email?: string | null;
  hasEmail?: boolean;
}

/** Profile remembered on this phone: `owned` = created here, `active` = signed in now. */
export interface SocialLoginAccount extends SocialProfileSummary {
  owned: boolean;
  active: boolean;
}

export interface SocialPoll {
  options: { text: string; votes: number }[];
  total: number;
  /** Epoch ms. */
  endsAt: number;
  ended: boolean;
  /** Zero-based choice of the viewer; absent in `poll` deltas (the client keeps its own). */
  myVote?: number | null;
}

/** Parent of a reply; `handle` is "" when the parent was deleted. */
export interface SocialReplyTo {
  id: number;
  handle: string;
}

export interface SocialPost {
  id: number;
  kind: "post" | "reply" | "quote" | "repost";
  author: SocialProfileSummary;
  body: string | null;
  media: string[];
  /** Epoch ms. */
  createdAt: number;
  editedAt: number | null;
  parentId: number | null;
  /** Quoted original (kind quote) or reposted original (kind repost), one level deep. */
  quote: SocialPost | null;
  replyTo?: SocialReplyTo | null;
  poll?: SocialPoll | null;
  counts: {
    likes: number;
    replies: number;
    reposts: number;
    quotes: number;
    views: number;
    bookmarks: number;
  };
  viewer: { liked: boolean; reposted: boolean; bookmarked: boolean };
  mentions: SocialProfileSummary[];
  editCount?: number;
}

export type SocialNotificationKind =
  "like" | "reply" | "repost" | "quote" | "mention" | "follow";

export interface SocialNotification {
  id: number;
  kind: SocialNotificationKind;
  actor: SocialProfileSummary;
  post: SocialPost | null;
  /** Epoch ms. */
  createdAt: number;
  seen: boolean;
}

export interface SocialLimits {
  /** Post characters without a badge that raises it. */
  bodyMax: number;
  /** Images per post without a badge that raises it. */
  mediaMax: number;
  bioMax: number;
  handleMin: number;
  handleMax: number;
  pollMaxOptions?: number;
  pollMaxDays?: number;
  /** Report reason ids (`config.kiwitter.reportReasons`); the kit falls back to SOCIAL_REPORT_REASONS. */
  reportReasons?: SocialReportReason[];
}

export interface SocialPage<T> {
  items: T[];
  hasMore: boolean;
}

export interface SocialPollDraft {
  options: string[];
  durationMinutes: number;
}

export interface SocialCreateInput {
  body?: string;
  media?: string[];
  kind?: "post" | "reply" | "quote";
  parentId?: number;
  quoteId?: number;
  poll?: SocialPollDraft;
}

export type SocialDelta =
  | { type: "post"; post: SocialPost }
  | { type: "postRemoved"; id: number }
  | { type: "profile"; profile: SocialProfile }
  | { type: "counts"; id: number; counts: Partial<SocialPost["counts"]> }
  | { type: "poll"; id: number; poll: SocialPoll }
  | { type: "feedHint"; id: number }
  | { type: "notif"; item: SocialNotification; unread: number }
  | { type: "banned"; ban: SocialBan }
  | { type: "unbanned" }
  | { type: "profileDeleted"; id: number }
  /** DM partner `id` came online / went offline. */
  | { type: "presence"; id: number; online: boolean }
  /** Limits, plan offers or badge features changed in the admin panel. */
  | { type: "config"; limits: SocialLimits; plans: SocialPlanConfigs; features: SocialBadgeFeatureMap }
  /** This phone left the profile elsewhere (another session, or the owner changed the password): reload. */
  | { type: "signedOut"; reason?: "password" };

/** Account suspension set by an admin. */
export interface SocialBan {
  reason: string | null;
  /** Epoch ms. */
  bannedAt: number;
  /** Epoch ms, null = permanent. */
  until: number | null;
  permanent: boolean;
}

export type SocialFeedMode = "foryou" | "following";

export type SocialPostAction =
  "reply" | "repost" | "quote" | "like" | "bookmark" | "views";

export type SocialReactionKind = "like" | "bookmark" | "repost";

export interface SocialProfilePatch {
  displayName?: string;
  bio?: string;
  avatarUrl?: string;
  bannerUrl?: string;
  location?: string;
}

/** Every social callback answer: `ok` plus the payload fields, which are absent on failure. */
export type SocialResponse<T = object> = {
  ok: boolean;
  error?: string;
  message?: string;
} & Partial<T>;

/** Paid plans a profile can buy. */
export type SocialPlan = "premium" | "verified";

/** once = paid once, kept for good; timed = one period, no renewal; subscription = renews every period. */
export type SocialPlanMode = "once" | "timed" | "subscription";

/** What holding a badge unlocks; a profile with several badges gets the widest of each. */
export interface SocialBadgeFeatures {
  edit: boolean;
  /** Edit window after posting. */
  editMinutes: number;
  /** Posts up to `bodyMax` characters. */
  longPosts: boolean;
  bodyMax: number;
  /** Up to `mediaMax` images per post. */
  moreMedia: boolean;
  mediaMax: number;
  /** Replies shown first with an accent bar. */
  highlight: boolean;
}

export type SocialBadgeFeatureMap = Partial<Record<SocialBadge, SocialBadgeFeatures>>;

/** Plan offer from the snapshot. */
export interface SocialPlanConfig {
  active: boolean;
  price: number;
  mode: SocialPlanMode;
  periodDays: number;
  features: SocialBadgeFeatures;
  /** Custom currency sign, missing = the phone's money format. */
  currencySymbol?: string;
}

export type SocialPlanConfigs = Partial<Record<SocialPlan, SocialPlanConfig>>;

/** Viewer's plan: `admin` = granted by the city, `lifetime` = bought for good, `auto` = renews, `inGrace` = renewal failed and is retried (epoch ms). */
export interface SocialPlanStatus {
  on: boolean;
  admin: boolean;
  lifetime: boolean;
  auto: boolean;
  until?: number | null;
  since?: number | null;
  inGrace: boolean;
}

export interface SocialPlanInfo {
  plan: SocialPlan;
  active: boolean;
  price: number;
  mode: SocialPlanMode;
  periodDays: number;
  graceDays: number;
  features: SocialBadgeFeatures;
  /** Extra perk lines from the config, keyed by language code (the phone picks its own, English fallback). */
  extraPerks?: Record<string, string>[];
  /** Custom currency sign, missing = the phone's money format. */
  currencySymbol?: string;
  status: SocialPlanStatus;
}

/** `signedOut`: no profile, only the remembered `accounts`. `canCreate`: the phone owns fewer than `profileLimit` profiles. */
export type SocialDataResponse = SocialResponse<{
  profile: SocialProfile | null;
  accounts?: SocialLoginAccount[];
  canCreate?: boolean;
  profileLimit?: number;
  /** The profile was created on this phone (premium, password and deletion are its own). */
  owned?: boolean;
  limits: SocialLimits;
  feed: SocialPage<SocialPost>;
  unread: number;
  plans: SocialPlanConfigs;
  features: SocialBadgeFeatureMap;
  banned?: SocialBan;
  signedOut?: boolean;
  /** Online DM partners (profile ids); Lua may send an empty object for none. */
  online?: number[];
}>;
export type SocialPlanInfoResponse = SocialResponse<SocialPlanInfo>;
export type SocialPlanActionResponse = SocialResponse<{
  status: SocialPlanStatus;
  profile: SocialProfile;
}>;
export type SocialProfileResponse = SocialResponse<{
  profile: SocialProfile;
  posts: SocialPage<SocialPost>;
}>;
export type SocialPageResponse<T> = SocialResponse<SocialPage<T>>;
export type SocialPostResponse = SocialResponse<{ post: SocialPost }>;
export type SocialPostDetailResponse = SocialResponse<{
  post: SocialPost;
  replies: SocialPage<SocialPost>;
}>;
export type SocialFollowResponse = SocialResponse<{
  following: boolean;
  followersCount: number;
}>;
export type SocialSearchResponse = SocialResponse<{
  items: SocialProfileSummary[];
}>;
export type SocialOwnProfileResponse = SocialResponse<{
  profile: SocialProfile;
}>;
export type SocialRepostResponse = SocialResponse<{
  reposted: boolean;
  repostsCount: number;
}>;
export type SocialLikeResponse = SocialResponse<{
  liked: boolean;
  likesCount: number;
}>;
export type SocialBookmarkResponse = SocialResponse<{ bookmarked: boolean }>;
export type SocialVoteResponse = SocialResponse<{ poll: SocialPoll }>;
export type SocialNotificationsResponse = SocialResponse<
  SocialPage<SocialNotification> & { unread: number }
>;

export interface SocialTrend {
  tag: string;
  count: number;
}

export interface SocialExplore {
  trends: SocialTrend[];
  suggestions: SocialProfileSummary[];
}

/** Follower / following list row; `following` = the viewer follows that profile. */
export type SocialFollowItem = SocialProfileSummary & { following: boolean };

export type SocialFollowMode = "followers" | "following";

export type SocialReportKind = "post" | "profile" | "message";

/** Reason id from the server config ("spam", "harassment"...); lang key `UI_SOCIAL_REPORT_<REASON>`. */
export type SocialReportReason = string;

/** What a report is about; `label` = name or post excerpt, `sub` = @handle or author line. */
export interface SocialReportTarget {
  kind: SocialReportKind;
  id: number;
  label: string;
  sub?: string;
  avatar?: string | null;
}

export type SocialDmAction = "accept" | "decline";

export type SocialHashtagResponse = SocialResponse<
  SocialPage<SocialPost> & { count: number }
>;
export type SocialExploreResponse = SocialResponse<SocialExplore>;
export type SocialFollowListResponse = SocialResponse<
  SocialPage<SocialFollowItem>
>;
export type SocialBlockResponse = SocialResponse<{ blocked: boolean }>;
export type SocialBlockedResponse = SocialResponse<{
  items: SocialProfileSummary[];
}>;

/** What a mailed code is for: finishing a sign-up, resetting the password, adding or changing the e-mail. */
export type SocialCodePurpose = "signup" | "reset" | "email";

export interface SocialSignupInput {
  email: string;
  handle: string;
  displayName: string;
  password: string;
  avatarUrl?: string;
}

/** Mail addresses signed in on this phone, primary first. */
export type SocialEmailOptionsResponse = SocialResponse<{ addresses: string[] }>;
/** A code went out: `maskedEmail` names where (reset only when one was really sent), `resendIn` = seconds until another can be sent. */
export type SocialCodeSentResponse = SocialResponse<{ maskedEmail: string; resendIn: number }>;
/** Password reset answer: `login` = the account's handle (the login form is filled with it). */
export type SocialResetFinishResponse = SocialResponse<{ login: string; triesLeft: number }>;
export type SocialSignupVerifyResponse = SocialDataResponse & { triesLeft?: number };
/** "Log in with Mail" chooser row: one of the phone's mail accounts and the profile it already opens (none = a new one is made). */
export interface SocialMailAccount {
  address: string;
  profile?: { handle: string; displayName: string; avatarUrl?: string | null };
}
/** `suggestedName` = the phone owner's name, prefilled for a new profile. */
export type SocialMailAccountsResponse = SocialResponse<{ accounts: SocialMailAccount[]; suggestedName: string }>;
export type SocialEmailResponse = SocialResponse<{ email: string; maskedEmail: string; resendIn: number; triesLeft: number; profile: SocialProfile }>;

/** Toast input: any callback answer (or undefined when the call threw). */
export type SocialToastInput =
  { ok?: boolean; message?: string; error?: string } | undefined;
