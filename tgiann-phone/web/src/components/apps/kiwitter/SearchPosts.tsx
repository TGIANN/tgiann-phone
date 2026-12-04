import { SearchX, TextSearch } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import FeedList from "@/components/social/FeedList";
import EmptyState from "@/components/social/EmptyState";
import { useKiwitterDeletePost } from "@/components/apps/kiwitter/useKiwitterDeletePost";
import { useKiwitterPostSearch } from "@/components/apps/kiwitter/useKiwitterPostSearch";

interface SearchPostsProps {
  query: string;
  paddingStart: number;
  paddingEnd: number;
}

/** Post results for the typed text (or `#tag`), cursor paged; under 2 characters a hint instead. */
export default function SearchPosts({
  query,
  paddingStart,
  paddingEnd,
}: SearchPostsProps) {
  const lang = useLang();
  const search = useKiwitterPostSearch(query);
  const del = useKiwitterDeletePost();

  if (!search.valid) {
    return (
      <div
        className="absolute inset-x-0 bottom-0"
        style={{ top: `calc(var(--u) * ${paddingStart})` }}
      >
        <EmptyState
          icon={TextSearch}
          title={lang("UI_SOCIAL_MSG_SEARCH_SHORT")}
        />
      </div>
    );
  }

  return (
    <div className="absolute inset-0">
      <FeedList
        mode={`search-${query.trim()}`}
        items={search.items}
        hasMore={search.hasMore}
        loading={search.loading}
        loadingMore={search.loadingMore}
        onLoadMore={search.loadMore}
        paddingStart={paddingStart}
        paddingEnd={paddingEnd}
        emptyIcon={SearchX}
        emptyTitle={lang("UI_SOCIAL_SEARCH_POSTS_EMPTY")}
        emptyDesc=""
        onDelete={del.request}
        canDelete={del.canDelete}
        className="absolute inset-0"
      />
      {del.dialog}
    </div>
  );
}
