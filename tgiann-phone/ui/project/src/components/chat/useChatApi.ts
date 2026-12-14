import { useMemo } from "react";
import { fetchNui } from "@/lib/nui";
import type { ChatAttachment, ChatConversationsResult, ChatMessagesResult, ChatSendResult } from "@/types/phone";
import { resolveMock, useChatAdapter } from "@/components/chat/ChatContext";

/** NUI calls of the shared Messenger bridge, pre-tagged with the adapter's app id. */
export function useChatApi() {
  const { app, mocks } = useChatAdapter();

  return useMemo(
    () => ({
      conversations: (offset: number) =>
        fetchNui<ChatConversationsResult>(
          "chatConversations",
          { app, offset },
          { mockData: offset === 0 ? resolveMock(mocks?.conversations) : { ok: true, conversations: [], hasMore: false }, mockDelay: 250 }
        ),
      messages: (conversationId: number, offset: number) =>
        fetchNui<ChatMessagesResult>(
          "chatMessages",
          { app, conversationId, offset },
          { mockData: offset === 0 ? resolveMock(mocks?.messages) : { ok: true, messages: [], hasMore: false }, mockDelay: 200 }
        ),
      send: (data: { conversationId?: number; to?: string; body?: string; media?: string[]; attachment?: ChatAttachment }) =>
        fetchNui<ChatSendResult>("chatSend", { app, ...data }, { mockData: resolveMock(mocks?.send), mockDelay: 200 }),
      markRead: (conversationId: number) => fetchNui("chatMarkRead", { app, conversationId }).catch(() => {}),
      edit: (messageId: number, data: { body?: string; attachment?: ChatAttachment }) =>
        fetchNui<ChatSendResult>("chatEdit", { app, messageId, ...data }, { mockData: resolveMock(mocks?.send), mockDelay: 200 }),
      remove: (messageId: number) => fetchNui<ChatSendResult>("chatDelete", { app, messageId }, { mockData: resolveMock(mocks?.send), mockDelay: 200 }),
    }),
    [app, mocks]
  );
}
