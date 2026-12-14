import { fetchNui } from "@/lib/nui";
import type { SocialApi } from "@/components/social/SocialContext";
import type {
  SocialBadge,
  SocialDataResponse,
  SocialLoginAccount,
  SocialPlan,
  SocialPlanActionResponse,
  SocialPlanInfoResponse,
  SocialPostResponse,
  SocialProfile,
  SocialProfilePatch,
  SocialResponse,
} from "@/types/social";
import * as mocks from "@/dev/mockKiwitter";
import { mockKiwitterDmRequest } from "@/dev/mockKiwitterChat";
import {
  mockKiwitterDeleteAccount,
  mockKiwitterForgetAccount,
  mockKiwitterLogin,
  mockKiwitterSetPassword,
  mockKiwitterSignOut,
  mockKiwitterSwitchAccount,
} from "@/dev/mockKiwitterAccount";

export type KiwitterProfilePatch = SocialProfilePatch;

/** NUI names match the CALLBACKS proxy in client/kiwitter.lua. Paging is by cursor: `before` = last id shown, replies `after`. */
/** Kiwitter-only calls on top of the shared kit api. */
interface KiwitterExtraApi {
  data: () => Promise<SocialDataResponse>;
  planInfo: (plan: SocialPlan) => Promise<SocialPlanInfoResponse>;
  planBuy: (plan: SocialPlan) => Promise<SocialPlanActionResponse>;
  planCancel: (plan: SocialPlan) => Promise<SocialPlanActionResponse>;
  planResume: (plan: SocialPlan) => Promise<SocialPlanActionResponse>;
  editPost: (id: number, body: string) => Promise<SocialPostResponse>;
  setBadgePref: (
    badge: SocialBadge | null,
  ) => Promise<SocialResponse<{ profile: SocialProfile }>>;
  signOut: () => Promise<SocialResponse>;
  /** `login` = handle, @handle or e-mail. */
  login: (login: string, password: string) => Promise<SocialDataResponse>;
  switchAccount: (id: number) => Promise<SocialDataResponse>;
  forgetAccount: (
    id: number,
  ) => Promise<SocialResponse<{ accounts: SocialLoginAccount[] }>>;
  setPassword: (
    password: string,
    current?: string,
  ) => Promise<SocialResponse<{ profile: SocialProfile }>>;
  deleteAccount: (handle: string) => Promise<SocialResponse>;
  /** `allPosts`: new posts of profiles this phone does not follow notify too. */
  notifySettings: () => Promise<SocialResponse<{ allPosts: boolean }>>;
  setNotifySettings: (allPosts: boolean) => Promise<SocialResponse>;
}

export const kiwitterApi: SocialApi & KiwitterExtraApi = {
  data: () =>
    fetchNui<SocialDataResponse>(
      "kiwitterData",
      {},
      { mockData: mocks.mockKiwitterData(), mockDelay: 300 },
    ),
  feed: (mode, before) =>
    fetchNui(
      "kiwitterFeed",
      { mode, before },
      { mockData: mocks.mockKiwitterFeed(mode, before), mockDelay: 300 },
    ),
  profile: (ref) =>
    fetchNui(
      "kiwitterProfile",
      typeof ref === "number" ? { id: ref } : { handle: ref },
      { mockData: mocks.mockKiwitterProfile(ref), mockDelay: 300 },
    ),
  profilePosts: (id, before) =>
    fetchNui(
      "kiwitterProfilePosts",
      { id, before },
      { mockData: mocks.mockKiwitterProfilePosts(id, before), mockDelay: 300 },
    ),
  post: (id) =>
    fetchNui(
      "kiwitterPost",
      { id },
      { mockData: mocks.mockKiwitterPost(id), mockDelay: 300 },
    ),
  replies: (id, after) =>
    fetchNui(
      "kiwitterReplies",
      { id, after },
      { mockData: mocks.mockKiwitterReplies(id, after), mockDelay: 300 },
    ),
  createPost: (input) =>
    fetchNui("kiwitterCreatePost", input, {
      mockData: mocks.mockKiwitterCreatePost(input),
      mockDelay: 300,
    }),
  deletePost: (id) =>
    fetchNui(
      "kiwitterDeletePost",
      { id },
      { mockData: mocks.mockKiwitterDeletePost(id), mockDelay: 300 },
    ),
  repost: (id) =>
    fetchNui(
      "kiwitterRepost",
      { id },
      { mockData: mocks.mockKiwitterRepost(id), mockDelay: 300 },
    ),
  like: (id, on) =>
    fetchNui(
      "kiwitterLike",
      { id, on },
      { mockData: mocks.mockKiwitterLike(id, on), mockDelay: 150 },
    ),
  bookmark: (id, on) =>
    fetchNui(
      "kiwitterBookmark",
      { id, on },
      { mockData: mocks.mockKiwitterBookmark(id, on), mockDelay: 150 },
    ),
  bookmarks: (before) =>
    fetchNui(
      "kiwitterBookmarks",
      { before },
      { mockData: mocks.mockKiwitterBookmarks(before), mockDelay: 300 },
    ),
  vote: (id, choice) =>
    fetchNui(
      "kiwitterVote",
      { id, choice },
      { mockData: mocks.mockKiwitterVote(id, choice), mockDelay: 300 },
    ),
  viewed: (ids) =>
    fetchNui(
      "kiwitterViewed",
      { ids },
      { mockData: mocks.mockKiwitterViewed(ids), mockDelay: 50 },
    ),
  notifications: (before) =>
    fetchNui(
      "kiwitterNotifications",
      { before },
      { mockData: mocks.mockKiwitterNotifications(before), mockDelay: 300 },
    ),
  notificationsSeen: () =>
    fetchNui(
      "kiwitterNotificationsSeen",
      {},
      { mockData: mocks.mockKiwitterNotificationsSeen(), mockDelay: 100 },
    ),
  follow: (id, follow) =>
    fetchNui(
      "kiwitterFollow",
      { id, follow },
      { mockData: mocks.mockKiwitterFollow(id, follow), mockDelay: 300 },
    ),
  searchProfiles: (query) =>
    fetchNui(
      "kiwitterSearchProfiles",
      { query },
      { mockData: mocks.mockKiwitterSearch(query), mockDelay: 200 },
    ),
  updateProfile: (patch) =>
    fetchNui("kiwitterUpdateProfile", patch, {
      mockData: mocks.mockKiwitterUpdateProfile(patch),
      mockDelay: 300,
    }),
  searchPosts: (query, before) =>
    fetchNui(
      "kiwitterSearchPosts",
      { query, before },
      {
        mockData: mocks.mockKiwitterSearchPosts(query, before),
        mockDelay: 300,
      },
    ),
  hashtag: (tag, before) =>
    fetchNui(
      "kiwitterHashtag",
      { tag, before },
      { mockData: mocks.mockKiwitterHashtag(tag, before), mockDelay: 300 },
    ),
  explore: () =>
    fetchNui(
      "kiwitterExplore",
      {},
      { mockData: mocks.mockKiwitterExplore(), mockDelay: 300 },
    ),
  followers: (id, offset) =>
    fetchNui(
      "kiwitterFollowers",
      { id, offset },
      { mockData: mocks.mockKiwitterFollowers(id), mockDelay: 300 },
    ),
  following: (id, offset) =>
    fetchNui(
      "kiwitterFollowing",
      { id, offset },
      { mockData: mocks.mockKiwitterFollowing(id), mockDelay: 300 },
    ),
  profiles: (ids) =>
    fetchNui(
      "kiwitterProfiles",
      { ids },
      { mockData: mocks.mockKiwitterProfiles(ids), mockDelay: 150 },
    ),
  block: (id, on) =>
    fetchNui(
      "kiwitterBlock",
      { id, on },
      { mockData: mocks.mockKiwitterBlock(id, on), mockDelay: 300 },
    ),
  blocked: () =>
    fetchNui(
      "kiwitterBlocked",
      {},
      { mockData: mocks.mockKiwitterBlocked(), mockDelay: 300 },
    ),
  report: (kind, id, reason, note) =>
    fetchNui(
      "kiwitterReport",
      { kind, id, reason, note },
      { mockData: mocks.mockKiwitterReport(kind, id), mockDelay: 300 },
    ),
  planInfo: (plan) =>
    fetchNui(
      "kiwitterPlanInfo",
      { plan },
      { mockData: mocks.mockKiwitterPlanInfo(plan), mockDelay: 300 },
    ),
  planBuy: (plan) =>
    fetchNui(
      "kiwitterPlanBuy",
      { plan },
      { mockData: mocks.mockKiwitterPlanBuy(plan), mockDelay: 600 },
    ),
  planCancel: (plan) =>
    fetchNui(
      "kiwitterPlanCancel",
      { plan },
      { mockData: mocks.mockKiwitterPlanCancel(plan), mockDelay: 300 },
    ),
  planResume: (plan) =>
    fetchNui(
      "kiwitterPlanResume",
      { plan },
      { mockData: mocks.mockKiwitterPlanResume(plan), mockDelay: 300 },
    ),
  editPost: (id, body) =>
    fetchNui(
      "kiwitterEditPost",
      { id, body },
      { mockData: mocks.mockKiwitterEditPost(id, body), mockDelay: 300 },
    ),
  setBadgePref: (badge) =>
    fetchNui(
      "kiwitterSetBadgePref",
      { badge },
      { mockData: mocks.mockKiwitterSetBadgePref(badge), mockDelay: 300 },
    ),
  signOut: () =>
    fetchNui(
      "kiwitterSignOut",
      {},
      { mockData: mockKiwitterSignOut(), mockDelay: 300 },
    ),
  login: (login, password) =>
    fetchNui(
      "kiwitterLogin",
      { login, password },
      { mockData: mockKiwitterLogin(login, password), mockDelay: 500 },
    ),
  switchAccount: (id) =>
    fetchNui(
      "kiwitterSwitchAccount",
      { id },
      { mockData: mockKiwitterSwitchAccount(id), mockDelay: 300 },
    ),
  forgetAccount: (id) =>
    fetchNui(
      "kiwitterForgetAccount",
      { id },
      { mockData: mockKiwitterForgetAccount(id), mockDelay: 300 },
    ),
  setPassword: (password, current) =>
    fetchNui(
      "kiwitterSetPassword",
      { password, current },
      { mockData: mockKiwitterSetPassword(password, current), mockDelay: 500 },
    ),
  deleteAccount: (handle) =>
    fetchNui(
      "kiwitterDeleteAccount",
      { handle },
      { mockData: mockKiwitterDeleteAccount(handle), mockDelay: 600 },
    ),
  notifySettings: () =>
    fetchNui(
      "kiwitterNotifySettings",
      {},
      { mockData: { ok: true, allPosts: false }, mockDelay: 200 },
    ),
  setNotifySettings: (allPosts) =>
    fetchNui(
      "kiwitterSetNotifySettings",
      { allPosts },
      { mockData: { ok: true }, mockDelay: 200 },
    ),
  dmRequest: (conversationId, action) =>
    fetchNui(
      "kiwitterDmRequest",
      { conversationId, action },
      {
        mockData: mockKiwitterDmRequest(conversationId, action),
        mockDelay: 300,
      },
    ),
};
