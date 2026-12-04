import { Inbox, Mail } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import ConversationList from "@/components/chat/ConversationList";
import EmptyState from "@/components/social/EmptyState";
import SocialSegmented from "@/components/social/Segmented";
import { SOCIAL_TABBAR_H } from "@/components/social/SocialTabBar";
import { SOCIAL_TOPBAR_H } from "@/components/social/SocialTopBar";
import { useSocialTheme } from "@/components/social/socialTheme";
import {
  kiwitterNav,
  useKiwitterNav,
  type KiwitterMessagesMode,
} from "@/components/apps/kiwitter/kiwitterNav";
import type { ChatConversation } from "@/types/phone";

const SWITCH_H = 46;
const NO_NAMES: Record<string, string> = {};
const isChat = (c: ChatConversation) => !c.request;
const isRequest = (c: ChatConversation) => c.request === true;

/** DMs (Figma 811-9286): Chats | Requests pinned under the top bar, the kit's conversation list filtered by request state. */
export default function MessagesTab() {
  const lang = useLang();
  const t = useSocialTheme();
  const { messagesMode } = useKiwitterNav();
  const requests = messagesMode === "requests";
  const top = SOCIAL_TOPBAR_H + SWITCH_H;

  const empty = (
    <div className="absolute inset-0">
      <EmptyState
        icon={requests ? Inbox : Mail}
        title={lang(
          requests ? "UI_SOCIAL_REQUESTS_EMPTY" : "UI_SOCIAL_MESSAGES_EMPTY",
        )}
      />
    </div>
  );

  return (
    <div className="absolute inset-0">
      <div
        className="absolute inset-x-0 bottom-0 overflow-hidden"
        style={{ top: `calc(var(--u) * ${top})` }}
      >
        <ConversationList
          key={messagesMode}
          query=""
          displayNames={NO_NAMES}
          filter={requests ? isRequest : isChat}
          emptyState={empty}
          paddingStart={6}
          paddingEnd={SOCIAL_TABBAR_H + 80}
          className="absolute inset-0 px-[calc(var(--u)*16)]"
        />
      </div>
      <div
        className="absolute inset-x-0 z-10"
        style={{ top: `calc(var(--u) * ${SOCIAL_TOPBAR_H})`, background: t.bg }}
      >
        <SocialSegmented<KiwitterMessagesMode>
          variant="underline"
          className="justify-center"
          value={messagesMode}
          onChange={kiwitterNav.setMessagesMode}
          options={[
            { value: "chats", label: lang("UI_SOCIAL_CHATS") },
            { value: "requests", label: lang("UI_SOCIAL_REQUESTS") },
          ]}
        />
      </div>
    </div>
  );
}
