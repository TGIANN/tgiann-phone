import type { CSSProperties } from "react";
import { Ellipsis, Flag, UserRound, UserX } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { useChatTheme } from "@/components/chat/useChatTheme";
import Tooltip from "@/components/Tooltip";
import SocialMenu, {
  type SocialMenuItem,
} from "@/components/social/SocialMenu";

interface KiwitterChatMenuProps {
  blocked: boolean;
  /** A message of the other side exists (the report points at the latest one). */
  canReport: boolean;
  onReport: () => void;
  onBlock: () => void;
  onProfile: () => void;
}

/** "..." in the chat header (Figma 827-8550): View profile, Report conversation, Block / Unblock. */
export default function KiwitterChatMenu({
  blocked,
  canReport,
  onReport,
  onBlock,
  onProfile,
}: KiwitterChatMenuProps) {
  const lang = useLang();
  const t = useChatTheme();

  const items: SocialMenuItem[] = [
    {
      key: "profile",
      label: lang("UI_SOCIAL_VIEW_PROFILE"),
      icon: UserRound,
      onSelect: onProfile,
    },
    ...(canReport
      ? [
          {
            key: "report",
            label: lang("UI_SOCIAL_REPORT_CONVERSATION"),
            danger: true,
            icon: Flag,
            onSelect: onReport,
          },
        ]
      : []),
    {
      key: "block",
      label: lang(blocked ? "UI_SOCIAL_UNBLOCK" : "UI_SOCIAL_BLOCK"),
      danger: !blocked,
      icon: UserX,
      onSelect: onBlock,
    },
  ];

  return (
    <Tooltip label={lang("UI_SOCIAL_MORE")} side="bottom">
      <SocialMenu
        items={items}
        trigger={
          <button
            type="button"
            aria-label={lang("UI_SOCIAL_MORE")}
            className="flex size-[calc(var(--u)*36)] cursor-pointer items-center justify-center rounded-full transition duration-150 hover:[background:var(--chat-hover)] active:scale-92 data-[state=open]:[background:var(--chat-hover)]"
            style={
              {
                color: t.colors.headerText,
                "--chat-hover": t.colors.headerButton,
              } as CSSProperties
            }
          >
            <Ellipsis className="w-[calc(var(--u)*22)]" strokeWidth={2.2} />
          </button>
        }
      />
    </Tooltip>
  );
}
