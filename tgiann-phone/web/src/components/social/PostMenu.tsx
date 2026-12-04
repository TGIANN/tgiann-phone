import type { CSSProperties } from "react";
import { Ellipsis, Flag, Pencil, Trash2, UserMinus, UserPlus, UserX } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setComposer } from "@/store/socialSlice";
import type { SocialPost } from "@/types/social";
import { useLang } from "@/hooks/useLang";
import { useSocial, useSocialApp } from "@/components/social/SocialContext";
import { useSocialTheme } from "@/components/social/socialTheme";
import { useSocialActions } from "@/components/social/useSocialActions";
import SocialMenu, { type SocialMenuItem } from "@/components/social/SocialMenu";
import { perksOf } from "@/components/social/planPerks";
import IconButton from "@/components/common/IconButton";

interface PostMenuProps {
  post: SocialPost;
  /** Own posts: Delete row (the caller confirms). Without it an own post shows no menu. */
  onDelete?: (post: SocialPost) => void;
}

const EDITABLE = new Set<SocialPost["kind"]>(["post", "quote", "reply"]);

/** Viewers whose plan unlocks editing may edit their own post, reply or quote while it is younger than the edit window. */
function canEdit(post: SocialPost, editMinutes: number | undefined) {
  return editMinutes !== undefined && editMinutes > 0 && EDITABLE.has(post.kind) && post.createdAt + editMinutes * 60_000 > Date.now();
}

/** "..." menu of a card: own post → Edit (premium, inside the edit window) + Delete; others → Follow / Unfollow @handle, Report post, Block @handle (the last two through the adapter). */
export default function PostMenu({ post, onDelete }: PostMenuProps) {
  const { app, onReport, onBlock } = useSocial();
  const dispatch = useAppDispatch();
  const t = useSocialTheme();
  const lang = useLang();
  const actions = useSocialActions();
  const { profile, features } = useSocialApp();
  const ownId = profile?.id;
  const following = useAppSelector((s) => s.social.apps[app]?.profiles[post.author.id]?.viewer?.following === true);
  const own = ownId === post.author.id;
  if (own && !onDelete) return null;

  const items: SocialMenuItem[] = own
    ? [
        ...(canEdit(post, perksOf(profile, features).edit)
          ? [
              {
                key: "edit",
                label: lang("UI_SOCIAL_EDIT"),
                icon: Pencil,
                onSelect: () => dispatch(setComposer({ app, open: true, editId: post.id, body: post.body ?? "", media: [], poll: null, replyTo: null, quoteId: null })),
              },
            ]
          : []),
        { key: "delete", label: lang("UI_SOCIAL_DELETE"), danger: true, icon: Trash2, onSelect: () => onDelete?.(post) },
      ]
    : [
        {
          key: "follow",
          label: `${lang(following ? "UI_SOCIAL_UNFOLLOW" : "UI_SOCIAL_FOLLOW")} @${post.author.handle}`,
          icon: following ? UserMinus : UserPlus,
          onSelect: () => void actions.follow(post.author, following),
        },
        ...(onReport
          ? [
              {
                key: "report",
                label: lang("UI_SOCIAL_REPORT_POST"),
                danger: true,
                icon: Flag,
                onSelect: () => onReport({ kind: "post", id: post.id, label: post.body?.trim() || lang("UI_SOCIAL_MEDIA"), sub: `@${post.author.handle}`, avatar: post.author.avatarUrl }),
              },
            ]
          : []),
        ...(onBlock ? [{ key: "block", label: `${lang("UI_SOCIAL_BLOCK")} @${post.author.handle}`, danger: true, icon: UserX, onSelect: () => onBlock(post.author, true) }] : []),
      ];

  return (
    <SocialMenu
      items={items}
      trigger={
        <IconButton
          label={lang("UI_SOCIAL_MORE")}
          size={26}
          className="-mt-[calc(var(--u)*4)] text-[var(--social-muted)] hover:text-[var(--social-accent)]"
          style={{ "--social-muted": t.muted, "--social-accent": t.accent } as CSSProperties}
        >
          <Ellipsis className="size-[calc(var(--u)*17)]" strokeWidth={2} />
        </IconButton>
      }
    />
  );
}
