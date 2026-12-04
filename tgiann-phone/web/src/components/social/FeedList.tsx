import {
  useDeferredValue,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
  type UIEvent,
} from "react";
import { MessageSquareText, type LucideIcon } from "lucide-react";
import type { SocialPost, SocialPostAction } from "@/types/social";
import VirtualList from "@/components/VirtualList";
import { useLang } from "@/hooks/useLang";
import { useAnim } from "@/lib/anim";
import { useSlowFetch } from "@/hooks/useSlowFetch";
import { useSocialTheme } from "@/components/social/socialTheme";
import { useSocialActions } from "@/components/social/useSocialActions";
import { useViewTracker } from "@/components/social/useViewTracker";
import PostCard from "@/components/social/PostCard";
import EmptyState from "@/components/social/EmptyState";
import NewPostsPill from "@/components/social/NewPostsPill";
import { cn } from "@/lib/utils";

type Row =
  | { kind: "header" }
  | { kind: "post"; post: SocialPost }
  | { kind: "empty" }
  | { kind: "spinner" };

interface FeedListProps {
  /** Feed identity (mode, profile tab...): a new key never dims the previous rows. */
  mode: string;
  items: SocialPost[];
  hasMore: boolean;
  /** First page (re)fetch in flight: rows stay, dimmed only when it is slow. */
  loading: boolean;
  /** Next page fetch in flight. */
  loadingMore?: boolean;
  onLoadMore?: () => void;
  /** Scrolls with the list (profile header). */
  header?: ReactNode;
  paddingStart?: number;
  paddingEnd?: number;
  onScroll?: (e: UIEvent<HTMLElement>) => void;
  scrollElRef?: RefObject<HTMLDivElement | null>;
  emptyIcon?: LucideIcon;
  emptyTitle?: string;
  emptyDesc?: string;
  /** Defaults to the kit's `useSocialActions().onAction`. */
  onAction?: (kind: SocialPostAction, post: SocialPost) => void;
  /** Called for posts that may be deleted by the viewer (`canDelete`). */
  onDelete?: (post: SocialPost) => void;
  canDelete?: (post: SocialPost) => boolean;
  /** "New posts" pill (useSocialFeed `pendingCount` / `showPending`): shown while > 0; press shows them and scrolls to top. */
  pendingCount?: number;
  onShowPending?: () => Promise<void> | void;
  className?: string;
  /** Starts the scroller this far down (u), under a fixed bar; nothing scrolls under the bar then. */
  top?: number;
}

/** Virtualized post feed with dividers, an optional scrolling header, an empty state, view tracking and the new posts pill.
 *  Renders the list and the pill as siblings: give the parent a positioned box. */
export default function FeedList({
  mode,
  items,
  hasMore,
  loading,
  loadingMore = false,
  onLoadMore,
  header,
  paddingStart = 0,
  paddingEnd = 0,
  onScroll,
  scrollElRef,
  emptyIcon,
  emptyTitle,
  emptyDesc,
  onAction,
  onDelete,
  canDelete,
  pendingCount = 0,
  onShowPending,
  className,
  top,
}: FeedListProps) {
  const t = useSocialTheme();
  const anim = useAnim();
  const lang = useLang();
  const dim = useSlowFetch(loading && items.length > 0, mode);
  const actions = useSocialActions();
  const { observe } = useViewTracker();
  const ownRef = useRef<HTMLDivElement | null>(null);
  const listRef = scrollElRef ?? ownRef;
  const [showing, setShowing] = useState(false);
  const act = onAction ?? actions.onAction;

  // A page landing from the store renders its rows in a background pass, not inside the store update
  const feed = useDeferredValue(
    useMemo(() => ({ items, loading, hasMore }), [items, loading, hasMore]),
  );

  const rows = useMemo<Row[]>(() => {
    const list: Row[] = header ? [{ kind: "header" }] : [];
    if (feed.items.length > 0)
      for (const post of feed.items) list.push({ kind: "post", post });
    else if (feed.loading) list.push({ kind: "spinner" });
    else if (!feed.hasMore) list.push({ kind: "empty" });
    return list;
  }, [header, feed]);

  const showPending = async () => {
    if (!onShowPending || showing) return;
    setShowing(true);
    await Promise.resolve(onShowPending()).catch(() => {});
    setShowing(false);
    requestAnimationFrame(() =>
      listRef.current?.scrollTo({
        top: 0,
        behavior: anim.dur(1) > 0 ? "smooth" : "auto",
      }),
    );
  };

  const renderRow = (row: Row, index: number) => {
    if (row.kind === "header") return header;
    if (row.kind === "empty")
      return (
        <EmptyState
          icon={emptyIcon ?? MessageSquareText}
          title={emptyTitle ?? lang("UI_SOCIAL_FEED_EMPTY")}
          desc={emptyDesc ?? lang("UI_SOCIAL_FEED_EMPTY_DESC")}
        />
      );
    if (row.kind === "spinner") {
      return (
        <div className="flex justify-center py-[calc(var(--u)*40)]">
          <span
            className="size-[calc(var(--u)*22)] animate-spin rounded-full border-[calc(var(--u)*2.5)]"
            style={{ borderColor: t.divider, borderTopColor: t.accent }}
          />
        </div>
      );
    }
    const last = index === rows.length - 1;
    const target =
      row.post.kind === "repost" && row.post.quote ? row.post.quote : row.post;
    return (
      <div className="relative">
        <PostCard
          post={row.post}
          onAction={act}
          onDelete={onDelete && canDelete?.(target) ? onDelete : undefined}
          viewRef={observe}
        />
        {!last && (
          <span
            className="pointer-events-none absolute inset-x-[calc(var(--u)*20)] bottom-0 h-px"
            style={{ background: t.divider }}
          />
        )}
      </div>
    );
  };

  return (
    <>
      <VirtualList<Row>
        items={rows}
        estimateSize={200}
        paddingStart={paddingStart}
        paddingEnd={paddingEnd}
        onScroll={onScroll}
        scrollElRef={listRef}
        getItemKey={(row) =>
          row.kind === "post" ? row.post.id : `__${row.kind}`
        }
        onLoadMore={onLoadMore}
        hasMore={feed.hasMore && feed.items.length > 0}
        loading={loadingMore || feed.loading}
        renderItem={renderRow}
        className={cn(
          "transition-opacity duration-200",
          dim && "opacity-50",
          className,
        )}
        style={
          top !== undefined ? { top: `calc(var(--u) * ${top})` } : undefined
        }
      />
      {onShowPending && (
        <NewPostsPill
          count={showing ? 0 : pendingCount}
          onPress={() => void showPending()}
          top={(top ?? 0) + paddingStart}
        />
      )}
    </>
  );
}
