import { createContext, useContext } from "react";
import type { ChatConversation, ChatConversationsResult, ChatMessagesResult, ChatSendResult } from "@/types/phone";
import { useAppSelector } from "@/app/hooks";
import { EMPTY_CHAT_APP, type ChatAppState } from "@/store/chatSlice";
import type { ChatThemeInput } from "@/components/chat/chatTheme";

/** Everything the shared chat screens need to know about one messaging app.
 *  A new app (whatsapp, instagram...) provides an adapter and composes the
 *  components under components/chat, no chat logic is rewritten. */
export type ChatMock<T> = T | (() => T);

export const resolveMock = <T,>(mock: ChatMock<T> | undefined): T | undefined => (typeof mock === "function" ? (mock as () => T)() : mock);

export interface ChatAdapter {
  /** Messenger app id, the `app` field of every chat NUI call. */
  app: string;
  /** Display name of an address (hook, may read contacts from the store). */
  useDisplayName: (address: string) => string;
  /** Avatar url of an address, if any (hook). */
  useAvatar: (address: string) => string | undefined;
  /** Raw address → human form (phone number formatting, @handle...). */
  formatAddress: (address: string) => string;
  /** Conversation list search: does the row match the typed query? */
  matchesQuery: (conversation: ChatConversation, query: string, displayName: string) => boolean;
  texts: {
    /** Small line above the first message of a thread. */
    textingWith?: (address: string) => string;
  };
  /** Browser-only fixtures. A function is called per request (stateful mocks); never use getters, React Compiler reads them during render. */
  mocks?: {
    conversations?: ChatMock<ChatConversationsResult>;
    messages?: ChatMock<ChatMessagesResult>;
    send?: ChatMock<ChatSendResult>;
  };
  /** Card pickers the app supports; a false one is hidden from the attach panel (default: all on). Voice covers recording and sharing. */
  attachments?: { contact?: boolean; note?: boolean; voice?: boolean; location?: boolean; money?: boolean };
  /** Own bubbles, send button, unread badge and highlights (default CHAT_DEFAULT_ACCENT). */
  accent?: string;
  /** Called with addresses the list or an open chat shows (each once per mount, batched); the app names the ones it does not know yet. */
  resolveAddresses?: (addresses: string[]) => void;
  /** Look of the chat screens (colors, shapes, header/row/bubble/input layout); unset parts keep the Messages look. */
  theme?: ChatThemeInput;
  /** Is the address online right now (hook)? Drives the dot on list avatars and the chat header when the theme shows it. */
  useOnline?: (address: string) => boolean;
}

export const CHAT_DEFAULT_ACCENT = "#0089ff";

export const ChatAdapterContext = createContext<ChatAdapter | null>(null);

export function useChatAdapter(): ChatAdapter {
  const adapter = useContext(ChatAdapterContext);
  if (!adapter) throw new Error("chat components need a ChatProvider");
  return adapter;
}

/** App accent; the default outside a ChatProvider too (cards rendered elsewhere). */
export function useChatAccent(): string {
  return useContext(ChatAdapterContext)?.accent ?? CHAT_DEFAULT_ACCENT;
}

/** Is a card picker enabled for this app? Money cards are opt-in (phone number apps only), the rest default on. */
export function useChatAttachment(kind: "contact" | "note" | "voice" | "location" | "money"): boolean {
  const value = useContext(ChatAdapterContext)?.attachments?.[kind];
  const locationSharing = useAppSelector((s) => s.phone.locationSharing);
  if (kind === "location" && !locationSharing) return false;
  return kind === "money" ? value === true : value !== false;
}

/** Store slice of the current chat app (empty defaults before the first load). */
export function useChatApp(): ChatAppState {
  const { app } = useChatAdapter();
  return useAppSelector((s) => s.chat.apps[app] ?? EMPTY_CHAT_APP);
}
