import type { SocialPost } from "@/types/social";
import Avatar from "@/components/Avatar";
import { useLang } from "@/hooks/useLang";
import { relativeTime } from "@/lib/format";
import { useSocial } from "@/components/social/SocialContext";
import { useSocialTheme } from "@/components/social/socialTheme";
import NameBadge from "@/components/social/NameBadge";
import RichText from "@/components/social/RichText";
import MediaGrid from "@/components/social/MediaGrid";

/** Quoted post inside a card: bordered, compact, opens the quoted post. */
export default function QuoteCard({ post }: { post: SocialPost }) {
  const { onOpenPost } = useSocial();
  const t = useSocialTheme();
  const lang = useLang();
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={(e) => {
        e.stopPropagation();
        onOpenPost(post.id);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") onOpenPost(post.id);
      }}
      className="flex cursor-pointer flex-col gap-[calc(var(--u)*8)] rounded-[calc(var(--u)*13)] p-[calc(var(--u)*12)] transition-colors duration-150 hover:bg-[var(--social-hover)]"
      style={{ border: `1px solid ${t.divider}`, "--social-hover": t.hover } as React.CSSProperties}
    >
      <div className="flex min-w-0 items-center gap-[calc(var(--u)*6)]">
        <Avatar src={post.author.avatarUrl} name={post.author.displayName} initialSize={10} className="size-[calc(var(--u)*22)] shrink-0" />
        <NameBadge profile={post.author} size={15} />
        <span className="min-w-0 shrink truncate text-[calc(var(--u)*13)]" style={{ color: t.muted }}>
          @{post.author.handle} · {relativeTime(post.createdAt, lang("UI_SOCIAL_NOW"))}
        </span>
      </div>
      {post.body && <RichText text={post.body} className="line-clamp-4 text-[calc(var(--u)*15)] leading-[1.35] font-medium" style={{ color: t.body }} />}
      {post.media.length > 0 && <MediaGrid media={post.media} radius={10} />}
    </div>
  );
}
