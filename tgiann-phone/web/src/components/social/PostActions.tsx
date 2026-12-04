import type { ComponentType, CSSProperties, MouseEvent } from "react";
import { Bookmark, Heart, MessageCircle, Repeat2, type LucideProps } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import RollingNumber from "@/components/common/RollingNumber";
import type { SocialPost, SocialPostAction } from "@/types/social";
import Tooltip from "@/components/Tooltip";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { useSocialTheme } from "@/components/social/socialTheme";
import RepostMenu from "@/components/social/RepostMenu";
import ViewsIcon from "@/components/social/ViewsIcon";

export const SOCIAL_LIKE = "#f91880";
export const SOCIAL_REPOST = "#00ba7c";

interface ActionDef {
  kind: SocialPostAction;
  icon: ComponentType<LucideProps>;
  label: string;
  count?: number;
  on?: boolean;
  tint: string;
}

interface PostActionsProps {
  post: SocialPost;
  onAction: (kind: SocialPostAction, post: SocialPost) => void;
}

/** Reply, repost (menu: repost / quote), like, views, bookmark with rolling counts; hover tints each in its own color. */
export default function PostActions({ post, onAction }: PostActionsProps) {
  const t = useSocialTheme();
  const anim = useAnim();
  const lang = useLang();
  const actions: ActionDef[] = [
    { kind: "reply", icon: MessageCircle, label: lang("UI_SOCIAL_ACTION_REPLY"), count: post.counts.replies, tint: t.accent },
    { kind: "repost", icon: Repeat2, label: lang("UI_SOCIAL_ACTION_REPOST"), count: post.counts.reposts + post.counts.quotes, on: post.viewer.reposted, tint: SOCIAL_REPOST },
    { kind: "like", icon: Heart, label: lang("UI_SOCIAL_ACTION_LIKE"), count: post.counts.likes, on: post.viewer.liked, tint: SOCIAL_LIKE },
    { kind: "views", icon: ViewsIcon, label: lang("UI_SOCIAL_ACTION_VIEWS"), count: post.counts.views, tint: t.accent },
    { kind: "bookmark", icon: Bookmark, label: lang("UI_SOCIAL_ACTION_BOOKMARK"), on: post.viewer.bookmarked, tint: t.accent },
  ];

  const press = (kind: SocialPostAction, e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (kind !== "repost") onAction(kind, post);
  };

  return (
    <div className="-ml-[calc(var(--u)*6)] flex items-center justify-between">
      {actions.map(({ kind, icon: Icon, label, count, on, tint }) => {
        const button = (
          <button
            type="button"
            aria-label={label}
            aria-pressed={on}
            onClick={(e) => press(kind, e)}
            className="group flex h-[calc(var(--u)*32)] cursor-pointer items-center gap-[calc(var(--u)*4)] rounded-full px-[calc(var(--u)*6)] text-[var(--social-idle)] transition-[color,transform,translate,scale,rotate] duration-150 hover:text-[var(--social-tint)] active:scale-94"
            style={{ "--social-idle": on ? tint : t.muted, "--social-tint": tint } as CSSProperties}
          >
            <AnimatePresence initial={false} mode="popLayout">
              <motion.span key={on ? "on" : "off"} {...(on ? anim.socialLike : {})} className="flex">
                <Icon className="size-[calc(var(--u)*19)]" strokeWidth={1.9} fill={on && kind !== "repost" ? "currentColor" : "none"} />
              </motion.span>
            </AnimatePresence>
            {count !== undefined && (
              <span className="flex min-w-[calc(var(--u)*14)] text-[calc(var(--u)*13)] leading-none font-medium tabular-nums">
                {count > 0 && (
                  <RollingNumber value={count} locales="en-US" format={{ notation: "compact", maximumFractionDigits: 1 }} transition={anim.socialThumb.transition} />
                )}
              </span>
            )}
          </button>
        );
        return (
          <Tooltip key={kind} label={label} side="top" className="inline-flex">
            {kind === "repost" ? <RepostMenu trigger={button} reposted={post.viewer.reposted} onPick={(pick) => onAction(pick, post)} /> : button}
          </Tooltip>
        );
      })}
    </div>
  );
}
