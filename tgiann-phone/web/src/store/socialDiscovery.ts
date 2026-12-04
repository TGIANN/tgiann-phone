import type { PayloadAction } from "@reduxjs/toolkit";
import { merge } from "@/store/socialMerge";
import { applyBlock, applyFollow } from "@/store/socialFollowSync";
import { appOf, followsKey, type SocialState, type WithApp } from "@/store/socialTypes";
import type { SocialExplore, SocialFollowItem, SocialFollowMode, SocialPage, SocialPost, SocialProfileSummary } from "@/types/social";

type SearchPage = WithApp<{ query: string } & SocialPage<SocialPost>>;
type TagPage = WithApp<{ tag: string; count?: number } & SocialPage<SocialPost>>;
type FollowPage = WithApp<{ mode: SocialFollowMode; id: number } & SocialPage<SocialFollowItem>>;

/** Phase 3 reducers (explore, post search, hashtags, follow lists, blocks, chat names), spread into the social slice. */
export const discoveryReducers = {
  setExplore: (s: SocialState, a: PayloadAction<WithApp<{ explore: SocialExplore }>>) => {
    appOf(s, a.payload.app).explore = a.payload.explore;
  },
  /** New query (or refetch) in flight: rows of another query are dropped, the same query keeps its rows. */
  setPostSearchLoading: (s: SocialState, a: PayloadAction<WithApp<{ query: string; loading: boolean }>>) => {
    const search = appOf(s, a.payload.app).postSearch;
    if (search.query !== a.payload.query) {
      search.items = [];
      search.hasMore = false;
    }
    search.query = a.payload.query;
    search.loading = a.payload.loading;
  },
  setPostSearch: (s: SocialState, a: PayloadAction<SearchPage>) => {
    appOf(s, a.payload.app).postSearch = { query: a.payload.query, items: a.payload.items, hasMore: a.payload.hasMore, loading: false };
  },
  /** Ignored when the query changed meanwhile. */
  appendPostSearch: (s: SocialState, a: PayloadAction<SearchPage>) => {
    const search = appOf(s, a.payload.app).postSearch;
    if (search.query !== a.payload.query) return;
    search.items = merge(search.items, a.payload.items);
    search.hasMore = a.payload.hasMore;
  },
  setHashtag: (s: SocialState, a: PayloadAction<TagPage>) => {
    const app = appOf(s, a.payload.app);
    app.hashtags[a.payload.tag] = { items: a.payload.items, hasMore: a.payload.hasMore, count: a.payload.count ?? app.hashtags[a.payload.tag]?.count ?? 0 };
  },
  appendHashtag: (s: SocialState, a: PayloadAction<TagPage>) => {
    const app = appOf(s, a.payload.app);
    const page = app.hashtags[a.payload.tag] ?? { items: [], hasMore: false, count: 0 };
    app.hashtags[a.payload.tag] = { items: merge(page.items, a.payload.items), hasMore: a.payload.hasMore, count: a.payload.count ?? page.count };
  },
  setFollows: (s: SocialState, a: PayloadAction<FollowPage>) => {
    appOf(s, a.payload.app).follows[followsKey(a.payload.mode, a.payload.id)] = { items: a.payload.items, hasMore: a.payload.hasMore };
  },
  appendFollows: (s: SocialState, a: PayloadAction<FollowPage>) => {
    const app = appOf(s, a.payload.app);
    const key = followsKey(a.payload.mode, a.payload.id);
    const page = app.follows[key] ?? { items: [], hasMore: false };
    app.follows[key] = { items: merge(page.items, a.payload.items), hasMore: a.payload.hasMore };
  },
  /** Follow toggle from a list row (optimistic, rollback or confirmation); counts move like `setFollowing`. */
  setFollowItem: (s: SocialState, a: PayloadAction<WithApp<{ id: number; following: boolean; followersCount?: number }>>) => {
    applyFollow(appOf(s, a.payload.app), a.payload.id, a.payload.following, a.payload.followersCount);
  },
  setBlocked: (s: SocialState, a: PayloadAction<WithApp<{ items: SocialProfileSummary[] }>>) => {
    appOf(s, a.payload.app).blocked = a.payload.items;
  },
  /** `profile` lets a fetched block list gain the row. */
  setBlock: (s: SocialState, a: PayloadAction<WithApp<{ id: number; on: boolean; profile?: SocialProfileSummary }>>) => {
    applyBlock(appOf(s, a.payload.app), a.payload.id, a.payload.on, a.payload.profile);
  },
  cacheProfiles: (s: SocialState, a: PayloadAction<WithApp<{ items: SocialProfileSummary[] }>>) => {
    const names = appOf(s, a.payload.app).addressNames;
    for (const item of a.payload.items) names[item.id] = item;
  },
};
