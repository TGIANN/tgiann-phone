import { useCallback, useEffect, useMemo, useState, type ReactNode, type RefObject } from "react";
import { useAppDispatch } from "@/app/hooks";
import { appendConversations, setConversations } from "@/store/chatSlice";
import { useChatAdapter, useChatApp } from "@/components/chat/ChatContext";
import { useChatApi } from "@/components/chat/useChatApi";
import { useLang } from "@/hooks/useLang";
import { useChatTheme } from "@/components/chat/useChatTheme";
import VirtualList from "@/components/VirtualList";
import ConversationRow from "@/components/chat/ConversationRow";
import { useResolveAddresses } from "@/components/chat/useResolveAddresses";
import type { ChatConversation } from "@/types/phone";

interface ConversationListProps {
  /** Lowercased, trimmed search text; empty = every conversation. */
  query: string;
  /** Names resolved by the app for the search filter (address → display name). */
  displayNames: Record<string, string>;
  paddingStart: number;
  paddingEnd: number;
  onScroll?: (e: React.UIEvent<HTMLElement>) => void;
  scrollElRef?: RefObject<HTMLDivElement | null>;
  className?: string;
  /** Rows to keep (Kiwitter: chats vs requests); applied before the search. */
  filter?: (conversation: ChatConversation) => boolean;
  /** Replaces the default "no conversations" line. */
  emptyState?: ReactNode;
}

/** Virtualized conversation list: first page once per session, older pages as the
 *  player scrolls down. Search filters the loaded rows. */
export default function ConversationList({ query, displayNames, paddingStart, paddingEnd, onScroll, scrollElRef, className, filter, emptyState }: ConversationListProps) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const { colors, row } = useChatTheme();
  const { app, matchesQuery } = useChatAdapter();
  const api = useChatApi();
  const { loaded, conversations, hasMoreConversations } = useChatApp();
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    if (loaded) return;
    api
      .conversations(0)
      .then((res) => {
        if (res?.ok && res.address) {
          dispatch(setConversations({ app, address: res.address, conversations: res.conversations ?? [], hasMore: res.hasMore === true }));
        }
      })
      .catch(() => {});
  }, [loaded, api, app, dispatch]);

  const loadMore = useCallback(async () => {
    if (loadingMore) return;
    setLoadingMore(true);
    try {
      const res = await api.conversations(conversations.length);
      if (res?.ok) dispatch(appendConversations({ app, conversations: res.conversations ?? [], hasMore: res.hasMore === true }));
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, conversations.length, api, app, dispatch]);

  const filtered = useMemo(() => {
    const kept = filter ? conversations.filter(filter) : conversations;
    if (!query) return kept;
    return kept.filter((c) => matchesQuery(c, query, displayNames[c.address] ?? ""));
  }, [conversations, query, displayNames, matchesQuery, filter]);

  useResolveAddresses(useMemo(() => conversations.map((c) => c.address), [conversations]));

  return (
    <VirtualList
      items={filtered}
      estimateSize={row.height}
      paddingStart={paddingStart}
      paddingEnd={paddingEnd}
      onScroll={onScroll}
      scrollElRef={scrollElRef}
      getItemKey={(c) => c.id}
      onLoadMore={query ? undefined : loadMore}
      hasMore={hasMoreConversations}
      loading={loadingMore || !loaded}
      renderItem={(conversation) => <ConversationRow conversation={conversation} />}
      empty={
        emptyState ?? (
          <p className="pt-[calc(var(--u)*240)] text-center text-[calc(var(--u)*14)]" style={{ color: colors.muted }}>
            {lang("UI_MSG_NO_CONVERSATIONS")}
          </p>
        )
      }
      className={className}
    />
  );
}
