import type { CSSProperties, Ref } from "react";
import { useAppSelector } from "@/app/hooks";
import type { SocialPost, SocialPostAction } from "@/types/social";
import Avatar from "@/components/Avatar";
import { useLang } from "@/hooks/useLang";
import { relativeTime } from "@/lib/format";
import { useSocial } from "@/components/social/SocialContext";
import { perksOf } from "@/components/social/planPerks";
import { useSocialTheme } from "@/components/social/socialTheme";
import { useSocialActions } from "@/components/social/useSocialActions";
import NameBadge from "@/components/social/NameBadge";
import RichText from "@/components/social/RichText";
import MediaGrid from "@/components/social/MediaGrid";
import QuoteCard from "@/components/social/QuoteCard";
import PostActions from "@/components/social/PostActions";
import PostMenu from "@/components/social/PostMenu";
import RepostHeader from "@/components/social/RepostHeader";
import ReplyingTo from "@/components/social/ReplyingTo";
import PollCard from "@/components/social/PollCard";
import { cn } from "@/lib/utils";

interface PostCardProps {
  post: SocialPost;
  /** No action row, no menu and no card tap (composer reply preview). */
  compact?: boolean;
  /** Main post of a detail screen: no card tap, actions and menu stay. */
  detail?: boolean;
  /** Defaults to the kit's `useSocialActions().onAction` (optimistic like/bookmark/repost, reply/quote composer). */
  onAction?: (kind: SocialPostAction, post: SocialPost) => void;
  /** Delete row in the "..." menu for the viewer's own posts (the caller confirms). */
  onDelete?: (post: SocialPost) => void;
  /** View tracking (`useViewTracker().observe`): the root carries `data-post-id` / `data-author-id` of the shown post. */
  viewRef?: Ref<HTMLDivElement>;
}

/** One post: repost header, avatar, name + badge, handle and age (+ "edited"), "..." menu, reply line, rich body, pictures, poll,
 *  quoted post, actions. Premium authors' replies carry an accent bar on the left. A repost row shows the original with the reposter above it. Tap opens the shown post. */
export default function PostCard({ post, compact = false, detail = false, onAction, onDelete, viewRef }: PostCardProps) {
  const { app, onOpenPost, onOpenProfile } = useSocial();
  const t = useSocialTheme();
  const lang = useLang();
  const actions = useSocialActions();
  const ownId = useAppSelector((s) => s.social.apps[app]?.profile?.id);
  const repost = post.kind === "repost" && post.quote ? post : null;
  const shown = repost?.quote ?? post;
  const features = useAppSelector((s) => s.social.apps[app]?.features);
  const highlighted = perksOf(shown.author, features).highlight;
  const act = onAction ?? actions.onAction;
  const tappable = !compact && !detail;
  const openProfile = (e: React.MouseEvent) => {
    e.stopPropagation();
    onOpenProfile(shown.author.id);
  };

  return (
    <div
      ref={viewRef}
      data-post-id={shown.id}
      data-author-id={shown.author.id}
      role={tappable ? "button" : undefined}
      tabIndex={tappable ? 0 : undefined}
      onClick={tappable ? () => onOpenPost(shown.id) : undefined}
      onKeyDown={tappable ? (e) => e.key === "Enter" && e.target === e.currentTarget && onOpenPost(shown.id) : undefined}
      className={cn(
        "relative flex flex-col",
        !compact && "gap-[calc(var(--u)*6)] px-[calc(var(--u)*20)] py-[calc(var(--u)*14)]",
        tappable && "cursor-pointer transition-colors duration-150 hover:bg-[var(--social-hover)]"
      )}
      style={{ "--social-hover": t.hover } as CSSProperties}
    >
      {!compact && shown.kind === "reply" && highlighted && (
        <span className="absolute top-[calc(var(--u)*14)] bottom-[calc(var(--u)*14)] left-0 w-[calc(var(--u)*3)] rounded-r-full" style={{ background: t.accent }} />
      )}
      {repost && !compact && <RepostHeader reposter={repost.author} mine={repost.author.id === ownId} />}
      <div className="flex gap-[calc(var(--u)*8)]">
        <button type="button" onClick={openProfile} className="h-fit shrink-0 cursor-pointer rounded-full transition-[opacity,transform,translate,scale,rotate] duration-150 hover:opacity-85 active:scale-95">
          <Avatar src={shown.author.avatarUrl} name={shown.author.displayName} initialSize={16} className="size-[calc(var(--u)*40)]" />
        </button>
        <div className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*10)]">
          <div className="flex min-w-0 items-start gap-[calc(var(--u)*8)]">
            <button type="button" onClick={openProfile} className="flex min-w-0 flex-1 cursor-pointer flex-col items-start text-left">
              <NameBadge profile={shown.author} size={17} className="max-w-full hover:underline" />
              <span className="max-w-full truncate text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ color: t.muted }}>
                @{shown.author.handle}
              </span>
            </button>
            <span className="shrink-0 pt-[calc(var(--u)*3)] text-[calc(var(--u)*13)] leading-none tabular-nums" style={{ color: t.muted }}>
              {relativeTime(shown.createdAt, lang("UI_SOCIAL_NOW"))}
              {shown.editedAt ? ` · ${lang("UI_SOCIAL_EDITED")}` : ""}
            </span>
            {!compact && <PostMenu post={shown} onDelete={onDelete} />}
          </div>
          {shown.kind === "reply" && shown.replyTo && <ReplyingTo replyTo={shown.replyTo} />}
          {shown.body && <RichText text={shown.body} className="text-[calc(var(--u)*15)] leading-[1.35] font-medium" style={{ color: t.body }} />}
          {shown.media.length > 0 && <MediaGrid media={shown.media} />}
          {shown.poll && <PollCard post={shown} poll={shown.poll} />}
          {shown.quote && <QuoteCard post={shown.quote} />}
          {!compact && <PostActions post={shown} onAction={act} />}
        </div>
      </div>
    </div>
  );
}
