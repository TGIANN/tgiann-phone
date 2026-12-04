import { Ellipsis, Flag, UserX } from "lucide-react";
import type { SocialProfile } from "@/types/social";
import { useLang } from "@/hooks/useLang";
import { useSocial } from "@/components/social/SocialContext";
import { useSocialTheme } from "@/components/social/socialTheme";
import SocialMenu, { type SocialMenuItem } from "@/components/social/SocialMenu";
import IconButton from "@/components/common/IconButton";

/** "..." beside Follow on another profile: Block / Unblock and Report through the adapter. Hidden when the adapter has neither. */
export default function ProfileMenu({ profile }: { profile: SocialProfile }) {
  const { onBlock, onReport } = useSocial();
  const t = useSocialTheme();
  const lang = useLang();
  if (profile.mine || (!onBlock && !onReport)) return null;
  const blocked = profile.viewer?.blocked === true;

  const items: SocialMenuItem[] = [
    ...(onBlock ? [{ key: "block", label: `${lang(blocked ? "UI_SOCIAL_UNBLOCK" : "UI_SOCIAL_BLOCK")} @${profile.handle}`, danger: !blocked, icon: UserX, onSelect: () => onBlock(profile, !blocked) }] : []),
    ...(onReport
      ? [
          {
            key: "report",
            label: lang("UI_SOCIAL_REPORT_PROFILE"),
            danger: true,
            icon: Flag,
            onSelect: () => onReport({ kind: "profile", id: profile.id, label: profile.displayName, sub: `@${profile.handle}`, avatar: profile.avatarUrl }),
          },
        ]
      : []),
  ];

  return (
    <SocialMenu
      items={items}
      trigger={
        <IconButton label={lang("UI_SOCIAL_MORE")} size={34} style={{ border: `1px solid ${t.divider}`, color: t.text }}>
          <Ellipsis className="size-[calc(var(--u)*18)]" strokeWidth={2} />
        </IconButton>
      }
    />
  );
}
