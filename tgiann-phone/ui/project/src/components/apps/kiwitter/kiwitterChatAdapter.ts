import { useAppSelector } from "@/app/hooks";
import type { ChatAdapter } from "@/components/chat/ChatContext";
import { KIWITTER_ACCENT } from "@/components/apps/kiwitter/kiwitterTheme";
import { kiwitterChatTheme } from "@/components/apps/kiwitter/kiwitterChatTheme";
import {
  formatKiwitterAddress,
  kiwitterAddressId,
  resolveKiwitterAddresses,
  useKiwitterAddressAvatar,
  useKiwitterAddressName,
} from "@/components/apps/kiwitter/useKiwitterAddressNames";
import {
  mockKiwitterConversations,
  mockKiwitterMessages,
  mockKiwitterSend,
} from "@/dev/mockKiwitterChat";

/** Browser mode: functions, called per request so every call reads the stateful mock. */
const MOCKS: ChatAdapter["mocks"] = __PHONE_MOCK__
  ? {
      conversations: mockKiwitterConversations,
      messages: mockKiwitterMessages,
      send: mockKiwitterSend,
    }
  : undefined;

/** Presence of a DM partner (`kiwitter:<id>`) from the social store. */
function useKiwitterOnline(address: string): boolean {
  const id = kiwitterAddressId(address);
  return useAppSelector(
    (s) => id !== null && s.social.apps.kiwitter?.online[id] === true,
  );
}

/** Kiwitter DMs on the shared Messenger: `kiwitter:<profileId>` addresses named from the social store, no contact/note cards. */
export const KIWITTER_CHAT_ADAPTER: ChatAdapter = {
  app: "kiwitter",
  useDisplayName: useKiwitterAddressName,
  useAvatar: useKiwitterAddressAvatar,
  formatAddress: formatKiwitterAddress,
  matchesQuery: (conversation, query, displayName) =>
    displayName.toLowerCase().includes(query) ||
    formatKiwitterAddress(conversation.address).toLowerCase().includes(query),
  texts: {},
  attachments: { contact: false, note: false, voice: true },
  accent: KIWITTER_ACCENT,
  theme: kiwitterChatTheme,
  useOnline: useKiwitterOnline,
  resolveAddresses: resolveKiwitterAddresses,
  mocks: MOCKS,
};
