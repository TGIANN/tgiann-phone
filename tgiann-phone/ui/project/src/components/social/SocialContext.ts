import { createContext, createElement, useContext, type ReactNode } from "react";
import { useAppSelector } from "@/app/hooks";
import { EMPTY_SOCIAL_APP, type SocialAppState } from "@/store/socialSlice";
import type {
  SocialBlockedResponse,
  SocialBlockResponse,
  SocialBookmarkResponse,
  SocialDmAction,
  SocialExploreResponse,
  SocialCreateInput,
  SocialFeedMode,
  SocialFollowListResponse,
  SocialFollowResponse,
  SocialHashtagResponse,
  SocialLikeResponse,
  SocialNotificationsResponse,
  SocialOwnProfileResponse,
  SocialPageResponse,
  SocialPost,
  SocialPostDetailResponse,
  SocialPostResponse,
  SocialProfilePatch,
  SocialProfileResponse,
  SocialProfileSummary,
  SocialReportKind,
  SocialReportReason,
  SocialReportTarget,
  SocialRepostResponse,
  SocialResponse,
  SocialSearchResponse,
  SocialToastInput,
  SocialVoteResponse,
} from "@/types/social";

/** Server calls of one social app; the app implements them with fetchNui (+ dev mocks). Paging is by cursor (post / row id). */
export interface SocialApi {
  feed: (mode: SocialFeedMode, before?: number) => Promise<SocialPageResponse<SocialPost>>;
  /** Number = profile id, string = handle. */
  profile: (ref: number | string) => Promise<SocialProfileResponse>;
  profilePosts: (id: number, before?: number) => Promise<SocialPageResponse<SocialPost>>;
  /** Post + first reply page (detail screen). */
  post: (id: number) => Promise<SocialPostDetailResponse>;
  /** Replies oldest first, `after` = last loaded reply id. */
  replies: (id: number, after?: number) => Promise<SocialPageResponse<SocialPost>>;
  createPost: (input: SocialCreateInput) => Promise<SocialPostResponse>;
  deletePost: (id: number) => Promise<SocialResponse>;
  /** Toggles the viewer's repost of `id`. */
  repost: (id: number) => Promise<SocialRepostResponse>;
  like: (id: number, on: boolean) => Promise<SocialLikeResponse>;
  bookmark: (id: number, on: boolean) => Promise<SocialBookmarkResponse>;
  bookmarks: (before?: number) => Promise<SocialPageResponse<SocialPost>>;
  vote: (id: number, choice: number) => Promise<SocialVoteResponse>;
  viewed: (ids: number[]) => Promise<SocialResponse>;
  notifications: (before?: number) => Promise<SocialNotificationsResponse>;
  notificationsSeen: () => Promise<SocialResponse>;
  follow: (id: number, follow: boolean) => Promise<SocialFollowResponse>;
  searchProfiles: (query: string) => Promise<SocialSearchResponse>;
  updateProfile: (patch: SocialProfilePatch) => Promise<SocialOwnProfileResponse>;
  /** Post text search (2..60 chars), cursor = last post id. */
  searchPosts: (query: string, before?: number) => Promise<SocialPageResponse<SocialPost>>;
  /** Tag without `#`, lowercased. */
  hashtag: (tag: string, before?: number) => Promise<SocialHashtagResponse>;
  explore: () => Promise<SocialExploreResponse>;
  /** Offset paging (page 25). */
  followers: (id: number, offset?: number) => Promise<SocialFollowListResponse>;
  following: (id: number, offset?: number) => Promise<SocialFollowListResponse>;
  /** Summaries by id (max 50), used to name chat addresses. */
  profiles: (ids: number[]) => Promise<SocialSearchResponse>;
  block: (id: number, on: boolean) => Promise<SocialBlockResponse>;
  blocked: () => Promise<SocialBlockedResponse>;
  report: (kind: SocialReportKind, id: number, reason: SocialReportReason, note?: string) => Promise<SocialResponse>;
  dmRequest: (conversationId: number, action: SocialDmAction) => Promise<SocialResponse>;
}

/** Everything the shared social components need to know about one app (Kiwitter, later others). */
export interface SocialAdapter {
  /** App id: store key, sheet theme key and camera return screen. */
  app: string;
  /** Brand color (links, badges, primary buttons). */
  accent: string;
  api: SocialApi;
  texts: { appName: string };
  /** Mention tap passes the lowercased handle, rows pass the id. */
  onOpenProfile: (ref: string | number) => void;
  onOpenPost: (id: number) => void;
  onOpenHashtag: (tag: string) => void;
  /** Shows the answer's `message` / `error` lang key (a failure text when the call threw); returns `ok`. */
  onToast: (res: SocialToastInput) => boolean;
  /** Opens the app's report sheet; menus hide "Report" without it. */
  onReport?: (target: SocialReportTarget) => void;
  /** Opens the app's block / unblock confirm (`on` = block); menus hide "Block" without it. */
  onBlock?: (profile: SocialProfileSummary, on: boolean) => void;
}

export const SocialAdapterContext = createContext<SocialAdapter | null>(null);

/** Provides the adapter and a full-size layer (`data-social-root`). */
export function SocialProvider({ adapter, children }: { adapter: SocialAdapter; children: ReactNode }) {
  return createElement(SocialAdapterContext.Provider, { value: adapter }, createElement("div", { "data-social-root": "", className: "absolute inset-0" }, children));
}

export function useSocial(): SocialAdapter {
  const adapter = useContext(SocialAdapterContext);
  if (!adapter) throw new Error("social components need a SocialProvider");
  return adapter;
}

/** Store slice of the current social app (empty defaults before the first load). */
export function useSocialApp(): SocialAppState {
  const { app } = useSocial();
  return useAppSelector((s) => s.social.apps[app] ?? EMPTY_SOCIAL_APP);
}
