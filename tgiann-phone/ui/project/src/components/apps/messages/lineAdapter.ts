import type { ChatAdapter } from "@/components/chat/ChatContext";

const useLabel = (address: string) => address;
const useNoAvatar = (): string | undefined => undefined;

/** Line tab of Messages: chats people started with a job line (911...). The server sends every caller as a ready
 *  label (name and / or number, or a ticket), the player answers as the line. No money cards from a line. */
export const LINE_CHAT_ADAPTER: ChatAdapter = {
  app: "smsline",
  useDisplayName: useLabel,
  useAvatar: useNoAvatar,
  formatAddress: (address) => address,
  matchesQuery: (_conversation, query, displayName) => displayName.toLowerCase().includes(query),
  texts: {},
  attachments: { money: false },
};
