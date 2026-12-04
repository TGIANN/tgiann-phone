import type { CSSProperties } from "react";
import { AtSign, Heart, MessageCircle, Quote, Repeat2, UserPlus, type LucideIcon } from "lucide-react";
import type { SocialNotification, SocialNotificationKind } from "@/types/social";
import Avatar from "@/components/Avatar";
import { useLang } from "@/hooks/useLang";
import { relativeTime } from "@/lib/format";
import { useSocial } from "@/components/social/SocialContext";
import { useSocialTheme } from "@/components/social/socialTheme";
import { SOCIAL_LIKE, SOCIAL_REPOST } from "@/components/social/PostActions";

const KINDS: Record<SocialNotificationKind, { icon: LucideIcon; key: string; fill?: boolean; tint?: string }> = {
  like: { icon: Heart, key: "UI_SOCIAL_NOTIF_LIKE", fill: true, tint: SOCIAL_LIKE },
  repost: { icon: Repeat2, key: "UI_SOCIAL_NOTIF_REPOST", tint: SOCIAL_REPOST },
  reply: { icon: MessageCircle, key: "UI_SOCIAL_NOTIF_REPLY" },
  quote: { icon: Quote, key: "UI_SOCIAL_NOTIF_QUOTE" },
  mention: { icon: AtSign, key: "UI_SOCIAL_NOTIF_MENTION" },
  follow: { icon: UserPlus, key: "UI_SOCIAL_NOTIF_FOLLOW" },
};

interface NotificationRowProps {
  item: SocialNotification;
  /** Row tap: the app opens the post (kinds with a post) or the actor (follow). */
  onOpen: (item: SocialNotification) => void;
}

/** In-app notification: kind glyph in its tint, actor avatar, "{name} liked your post", post excerpt; unseen rows are tinted. */
export default function NotificationRow({ item, onOpen }: NotificationRowProps) {
  const { onOpenProfile } = useSocial();
  const t = useSocialTheme();
  const lang = useLang();
  const kind = KINDS[item.kind] ?? KINDS.mention;
  const Icon = kind.icon;
  const tint = kind.tint ?? t.accent;
  const [before, after] = lang(kind.key, "\u0000").split("\u0000");
  const excerpt = item.post?.body || item.post?.quote?.body || null;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpen(item)}
      onKeyDown={(e) => e.key === "Enter" && onOpen(item)}
      className="relative flex cursor-pointer gap-[calc(var(--u)*12)] px-[calc(var(--u)*20)] py-[calc(var(--u)*14)] transition-colors duration-150 hover:bg-[var(--social-hover)]"
      style={{ "--social-hover": t.hover } as CSSProperties}
    >
      {!item.seen && <span className="pointer-events-none absolute inset-0" style={{ background: t.accent, opacity: 0.07 }} />}
      <span className="relative flex w-[calc(var(--u)*32)] shrink-0 justify-end pt-[calc(var(--u)*2)]" style={{ color: tint }}>
        <Icon className="size-[calc(var(--u)*24)]" strokeWidth={2} fill={kind.fill ? "currentColor" : "none"} />
      </span>
      <div className="relative flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*8)]">
        <div className="flex items-center justify-between gap-[calc(var(--u)*8)]">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenProfile(item.actor.id);
            }}
            className="cursor-pointer rounded-full transition-[opacity,transform,translate,scale,rotate] duration-150 hover:opacity-85 active:scale-95"
          >
            <Avatar src={item.actor.avatarUrl} name={item.actor.displayName} initialSize={13} className="size-[calc(var(--u)*32)]" />
          </button>
          <span className="shrink-0 text-[calc(var(--u)*13)] tabular-nums" style={{ color: t.muted }}>
            {relativeTime(item.createdAt, lang("UI_SOCIAL_NOW"))}
          </span>
        </div>
        <p className="text-[calc(var(--u)*15)] leading-[1.35]" style={{ color: t.body }}>
          {before}
          <span className="font-bold" style={{ color: t.text }}>
            {item.actor.displayName}
          </span>
          {after}
        </p>
        {excerpt && (
          <p className="line-clamp-2 text-[calc(var(--u)*14)] leading-[1.35]" style={{ color: t.muted }}>
            {excerpt}
          </p>
        )}
      </div>
    </div>
  );
}
