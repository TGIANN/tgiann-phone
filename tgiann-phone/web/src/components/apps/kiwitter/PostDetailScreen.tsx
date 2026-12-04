import { useMemo } from "react";
import { FileX, MessageCircle } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import VirtualList from "@/components/VirtualList";
import SocialTopBar, {
  SOCIAL_TOPBAR_H,
} from "@/components/social/SocialTopBar";
import PostCard from "@/components/social/PostCard";
import { useViewTracker } from "@/components/social/useViewTracker";
import EmptyState from "@/components/social/EmptyState";
import { useSocialTheme } from "@/components/social/socialTheme";
import { kiwitterNav } from "@/components/apps/kiwitter/kiwitterNav";
import { useKiwitterDeletePost } from "@/components/apps/kiwitter/useKiwitterDeletePost";
import { useKiwitterPostDetail } from "@/components/apps/kiwitter/useKiwitterPostDetail";
import {
  ParentLine,
  ReplyEntryRow,
} from "@/components/apps/kiwitter/DetailRows";
import type { SocialPost } from "@/types/social";

type Row =
  | { kind: "parent" }
  | { kind: "main" }
  | { kind: "entry" }
  | { kind: "reply"; post: SocialPost }
  | { kind: "empty" }
  | { kind: "spinner" };

/** One post full width: parent link for replies, the post, a reply entry row, then its replies (oldest first). */
export default function PostDetailScreen({ id }: { id: number }) {
  const lang = useLang();
  const t = useSocialTheme();
  const { post, loading, replies, hasMore, loadingMore, loadMore } =
    useKiwitterPostDetail(id);
  const del = useKiwitterDeletePost();
  const delMain = useKiwitterDeletePost(kiwitterNav.pop);
  const { observe } = useViewTracker();

  const rows = useMemo<Row[]>(() => {
    if (!post) return [];
    const list: Row[] = [];
    if (post.replyTo?.handle) list.push({ kind: "parent" });
    list.push({ kind: "main" }, { kind: "entry" });
    for (const reply of replies) list.push({ kind: "reply", post: reply });
    if (replies.length === 0)
      list.push({ kind: loading ? "spinner" : "empty" });
    return list;
  }, [post, replies, loading]);

  const renderRow = (row: Row, index: number) => {
    if (!post) return null;
    if (row.kind === "parent")
      return post.replyTo && <ParentLine replyTo={post.replyTo} />;
    if (row.kind === "main")
      return (
        <PostCard
          post={post}
          detail
          viewRef={observe}
          onDelete={delMain.canDelete(post) ? delMain.request : undefined}
        />
      );
    if (row.kind === "entry") return <ReplyEntryRow postId={post.id} />;
    if (row.kind === "empty")
      return (
        <EmptyState
          icon={MessageCircle}
          title={lang("UI_SOCIAL_REPLIES_EMPTY")}
          desc={lang("UI_SOCIAL_REPLIES_EMPTY_DESC")}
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
    return (
      <div className="relative">
        <PostCard
          post={row.post}
          viewRef={observe}
          onDelete={del.canDelete(row.post) ? del.request : undefined}
        />
        {index < rows.length - 1 && (
          <span
            className="pointer-events-none absolute inset-x-[calc(var(--u)*20)] bottom-0 h-px"
            style={{ background: t.divider }}
          />
        )}
      </div>
    );
  };

  return (
    <div className="absolute inset-0" style={{ background: t.bg }}>
      {post ? (
        <VirtualList<Row>
          items={rows}
          estimateSize={160}
          paddingStart={6}
          style={{ top: `calc(var(--u) * ${SOCIAL_TOPBAR_H})` }}
          paddingEnd={40}
          getItemKey={(row) =>
            row.kind === "reply" ? row.post.id : `__${row.kind}`
          }
          onLoadMore={loadMore}
          hasMore={hasMore}
          loading={loadingMore}
          renderItem={renderRow}
          className="absolute inset-x-0 bottom-0"
        />
      ) : (
        !loading && (
          <div className="absolute inset-0 flex items-center justify-center">
            <EmptyState icon={FileX} title={lang("UI_SOCIAL_MSG_NOT_FOUND")} />
          </div>
        )
      )}
      <SocialTopBar
        title={lang("UI_SOCIAL_POST")}
        onBack={kiwitterNav.pop}
        backLabel={lang("UI_SOCIAL_BACK")}
      />
      {del.dialog}
      {delMain.dialog}
    </div>
  );
}
