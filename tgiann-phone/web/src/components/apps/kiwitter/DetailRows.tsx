import type { CSSProperties } from "react";
import { CornerLeftUp } from "lucide-react";
import { useAppDispatch } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { setComposer } from "@/store/socialSlice";
import Avatar from "@/components/Avatar";
import { useSocialTheme } from "@/components/social/socialTheme";
import { KIWITTER_APP } from "@/components/apps/kiwitter/kiwitterAdapter";
import { kiwitterNav } from "@/components/apps/kiwitter/kiwitterNav";
import { useKiwitterState } from "@/components/apps/kiwitter/useKiwitterLoad";
import type { SocialReplyTo } from "@/types/social";

/** "Replying to @handle" above a reply opened full width; tap opens the parent. */
export function ParentLine({ replyTo }: { replyTo: SocialReplyTo }) {
  const lang = useLang();
  const t = useSocialTheme();
  return (
    <button
      type="button"
      onClick={() => kiwitterNav.push({ kind: "post", id: replyTo.id })}
      className="flex w-full cursor-pointer items-center gap-[calc(var(--u)*8)] px-[calc(var(--u)*20)] pt-[calc(var(--u)*12)] pb-[calc(var(--u)*2)] text-left text-[calc(var(--u)*13)] transition-[color,background-color,opacity] duration-150 hover:bg-[var(--kiwitter-hover)] active:opacity-70"
      style={{ color: t.muted, "--kiwitter-hover": t.hover } as CSSProperties}
    >
      <CornerLeftUp
        className="size-[calc(var(--u)*15)] shrink-0"
        strokeWidth={2}
      />
      <span className="truncate">
        {lang("UI_SOCIAL_REPLYING_TO", `@${replyTo.handle}`)}
      </span>
    </button>
  );
}

/** "Post your reply" row under the opened post: opens the composer in reply mode. */
export function ReplyEntryRow({ postId }: { postId: number }) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const t = useSocialTheme();
  const profile = useKiwitterState()?.profile;
  return (
    <div
      className="flex items-center gap-[calc(var(--u)*10)] border-b px-[calc(var(--u)*20)] py-[calc(var(--u)*12)]"
      style={{ borderColor: t.divider }}
    >
      <Avatar
        src={profile?.avatarUrl ?? null}
        name={profile?.displayName ?? ""}
        initialSize={13}
        className="size-[calc(var(--u)*32)] shrink-0"
      />
      <button
        type="button"
        onClick={() =>
          dispatch(
            setComposer({
              app: KIWITTER_APP,
              open: true,
              replyTo: postId,
              quoteId: null,
              poll: null,
            }),
          )
        }
        className="h-[calc(var(--u)*38)] flex-1 cursor-text rounded-full px-[calc(var(--u)*16)] text-left text-[calc(var(--u)*14)] transition-opacity duration-150 hover:opacity-85 active:opacity-70"
        style={{ background: t.input, color: t.muted }}
      >
        {lang("UI_SOCIAL_POST_REPLY_PLACEHOLDER")}
      </button>
    </div>
  );
}
