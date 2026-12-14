import { useCallback, useEffect, useRef } from "react";
import { useAppDispatch } from "@/app/hooks";
import { closeChat, setConversations } from "@/store/chatSlice";
import { useChatApp } from "@/components/chat/ChatContext";
import { useChatApi } from "@/components/chat/useChatApi";
import {
  kiwitterNav,
  useKiwitterNav,
} from "@/components/apps/kiwitter/kiwitterNav";

const KIWITTER = "kiwitter";

/** Conversation page 0 into the store; the server marks request rows, so live-created rows are refetched through it. */
export function useKiwitterConversationsRefresh() {
  const dispatch = useAppDispatch();
  const api = useChatApi();
  return useCallback(
    () =>
      api
        .conversations(0)
        .then((res) => {
          if (res?.ok && res.address)
            dispatch(
              setConversations({
                app: KIWITTER,
                address: res.address,
                conversations: res.conversations ?? [],
                hasMore: res.hasMore === true,
              }),
            );
        })
        .catch(() => {}),
    [api, dispatch],
  );
}

/** Keeps the Kiwitter chat route and the chat store in step (either side may move first), loads the list for the tab badge
 *  and refetches it when a pushed message opens a conversation the list has not seen yet (request flag). */
export function useKiwitterChatSync() {
  const dispatch = useAppDispatch();
  const { stack } = useKiwitterNav();
  const {
    loaded,
    conversations,
    myAddress,
    activeConversationId,
    draftAddress,
  } = useChatApp();
  const refresh = useKiwitterConversationsRefresh();
  const chatOpen = activeConversationId !== null || draftAddress !== null;
  const hasRoute = stack.some((r) => r.kind === "chat");
  const prev = useRef({ chatOpen, hasRoute });
  const known = useRef<Set<number> | null>(null);

  useEffect(() => {
    const was = prev.current;
    prev.current = { chatOpen, hasRoute };
    if (chatOpen && !hasRoute) {
      if (was.hasRoute) dispatch(closeChat({ app: KIWITTER }));
      else kiwitterNav.push({ kind: "chat" });
    } else if (!chatOpen && hasRoute) {
      kiwitterNav.dropChat();
    }
  }, [chatOpen, hasRoute, dispatch]);

  useEffect(() => {
    if (!loaded) void refresh();
  }, [loaded, refresh]);

  useEffect(() => {
    if (!loaded) return;
    const ids = new Set(conversations.map((c) => c.id));
    const seen = known.current;
    known.current = ids;
    if (!seen) return;
    const fresh = conversations.some(
      (c) =>
        !seen.has(c.id) &&
        c.request === undefined &&
        c.lastMessage &&
        c.lastMessage.sender !== myAddress,
    );
    if (fresh) void refresh();
  }, [loaded, conversations, myAddress, refresh]);
}
