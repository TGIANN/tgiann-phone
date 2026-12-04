import type { SocialReplyTo } from "@/types/social";
import { useLang } from "@/hooks/useLang";
import { useSocial } from "@/components/social/SocialContext";
import { useSocialTheme } from "@/components/social/socialTheme";

/** "Replying to @handle" line of a reply; tap opens the parent. Hidden when the parent is gone. */
export default function ReplyingTo({ replyTo }: { replyTo: SocialReplyTo }) {
  const { onOpenPost } = useSocial();
  const t = useSocialTheme();
  const lang = useLang();
  if (!replyTo.handle) return null;
  const [before, after] = lang("UI_SOCIAL_REPLYING_TO", "\u0000").split("\u0000");
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onOpenPost(replyTo.id);
      }}
      className="-mt-[calc(var(--u)*6)] w-fit max-w-full cursor-pointer truncate text-left text-[calc(var(--u)*13)] leading-[calc(var(--u)*17)] hover:underline"
      style={{ color: t.muted }}
    >
      {before}
      <span style={{ color: t.accent }}>@{replyTo.handle}</span>
      {after}
    </button>
  );
}
