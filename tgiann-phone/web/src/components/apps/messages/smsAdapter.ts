import type { ChatAdapter } from "@/components/chat/ChatContext";
import { useContactAvatar, useDisplayName } from "@/hooks/useContactName";
import { formatPhoneNumber } from "@/lib/format";
import { MOCK_CHAT_CONVERSATIONS, MOCK_CHAT_MESSAGES, MOCK_CHAT_SEND } from "@/dev/mockNui";

/** Native Messages app: addresses are raw phone numbers, names come from contacts. */
export function buildSmsAdapter(lang: (key: string, ...args: (string | number)[]) => string): ChatAdapter {
  return {
    app: "sms",
    useDisplayName,
    useAvatar: useContactAvatar,
    formatAddress: formatPhoneNumber,
    matchesQuery: (conversation, query, displayName) => {
      const digits = query.replace(/\D/g, "");
      return displayName.toLowerCase().includes(query) || (digits.length > 0 && conversation.address.includes(digits));
    },
    texts: {
      textingWith: (address) => lang("UI_MSG_TEXTING_WITH").replace("%s", formatPhoneNumber(address)),
    },
    attachments: { money: true },
    mocks: {
      conversations: MOCK_CHAT_CONVERSATIONS,
      messages: MOCK_CHAT_MESSAGES,
      send: MOCK_CHAT_SEND,
    },
  };
}
