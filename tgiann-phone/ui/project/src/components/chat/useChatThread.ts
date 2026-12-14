import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAppDispatch } from "@/app/hooks";
import { markConversationRead, prependMessages, setEditing, setThread, updateMessage } from "@/store/chatSlice";
import { resolveMock, useChatAdapter, useChatApp } from "@/components/chat/ChatContext";
import { useChatApi } from "@/components/chat/useChatApi";
import { buildChatRows } from "@/components/chat/chatRows";
import { useLang } from "@/hooks/useLang";
import { sendChat, sendChatResult, type ChatSendData } from "@/lib/chatSend";
import { openCameraForCapture } from "@/lib/cameraCapture";
import { CHAT_SCREENS } from "@/lib/chatApps";
import type { ChatAttachment, ChatMessage } from "@/types/phone";

/** Data and actions of the open chat: paged thread, read marking, send / edit / replace, new-message counting. */
export function useChatThread() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const { app, mocks } = useChatAdapter();
  const api = useChatApi();
  const { activeConversationId: conversationId, draftAddress, myAddress, conversations, messages, editing } = useChatApp();
  const conversation = conversations.find((c) => c.id === conversationId);
  const thread = conversationId !== null ? messages[conversationId] : undefined;
  const address = conversation?.address ?? draftAddress ?? "";
  const [busy, setBusy] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Only messages newer than this play the pop-in — the first page renders still
  const [mountLastId, setMountLastId] = useState(() => (thread?.loaded ? (thread.items[thread.items.length - 1]?.id ?? 0) : -1));
  const scrollToEndRef = useRef<((behavior?: "auto" | "smooth") => void) | null>(null);
  // Viewer left the bottom: incoming messages count into the pill instead of pulling the view down
  const [atEnd, setAtEnd] = useState(true);
  const [seenLastId, setSeenLastId] = useState(0);

  const items = useMemo(() => thread?.items ?? [], [thread?.items]);
  const lastId = items.length > 0 ? items[items.length - 1].id : 0;

  useEffect(() => {
    if (conversationId === null || thread?.loaded) return;
    api
      .messages(conversationId, 0)
      .then((res) => {
        if (!res?.ok) return;
        const page = res.messages ?? [];
        dispatch(setThread({ app, conversationId, messages: page, hasMore: res.hasMore === true }));
        setMountLastId(page[page.length - 1]?.id ?? 0);
      })
      .catch(() => {});
  }, [conversationId, thread?.loaded, api, app, dispatch]);

  // Every new message marks the thread read
  useEffect(() => {
    if (conversationId === null || lastId <= 0) return;
    dispatch(markConversationRead({ app, conversationId }));
    api.markRead(conversationId);
  }, [conversationId, lastId, api, app, dispatch]);

  // Pill count: messages from the other side that arrived after the viewer left the bottom
  const unseen = useMemo(() => (atEnd ? 0 : items.filter((m) => m.id > seenLastId && m.sender !== myAddress).length), [atEnd, items, seenLastId, myAddress]);

  const onAtEndChange = (value: boolean) => {
    setAtEnd(value);
    setSeenLastId(lastId);
  };

  const loadOlder = useCallback(async () => {
    if (conversationId === null || loadingMore) return;
    setLoadingMore(true);
    try {
      const res = await api.messages(conversationId, items.length);
      if (res?.ok) dispatch(prependMessages({ app, conversationId, messages: res.messages ?? [], hasMore: res.hasMore === true }));
    } finally {
      setLoadingMore(false);
    }
  }, [conversationId, loadingMore, items.length, api, app, dispatch]);

  /** Resolves false when the message did not go out (a refusal key is already shown as a banner). */
  const send = async (data: Omit<ChatSendData, "conversationId" | "to">) => {
    if (busy) return false;
    setBusy(true);
    try {
      const { message, error: refused } = await sendChatResult(app, { conversationId: conversationId ?? undefined, to: draftAddress ?? undefined, ...data }, resolveMock(mocks?.send));
      if (message) {
        // Own message always lands in view, even when scrolled up in the history
        requestAnimationFrame(() => scrollToEndRef.current?.());
      } else if (!refused) {
        setError(lang("UI_MSG_SEND_FAILED"));
      }
      return message !== null;
    } finally {
      setBusy(false);
    }
  };

  const applyUpdate = async (promise: Promise<{ ok?: boolean; message?: ChatMessage } | null>) => {
    const res = await promise;
    if (res?.ok && res.message) dispatch(updateMessage({ app, message: res.message }));
    else setError(lang("UI_MSG_EDIT_FAILED"));
  };

  const submitEdit = (body: string) => {
    if (!editing) return;
    const messageId = editing.messageId;
    dispatch(setEditing({ app, editing: null }));
    void applyUpdate(api.edit(messageId, { body }));
  };

  const replaceCard = (messageId: number, attachment: ChatAttachment) => void applyUpdate(api.edit(messageId, { attachment }));

  const startEdit = (message: ChatMessage) => dispatch(setEditing({ app, editing: { messageId: message.id, body: message.body ?? "" } }));
  const cancelEdit = () => dispatch(setEditing({ app, editing: null }));
  const remove = (message: ChatMessage) => void applyUpdate(api.remove(message.id));

  // The camera screen replaces this one; the shot comes back through the capture callback
  const shootPhoto = () => {
    const target = { conversationId: conversationId ?? undefined, to: draftAddress ?? undefined };
    openCameraForCapture(CHAT_SCREENS[app], (url) => void sendChat(app, { ...target, media: [url] }, resolveMock(mocks?.send)));
  };

  const complete = thread?.loaded === true && !thread.hasMore;
  const rows = useMemo(() => buildChatRows({ items, myAddress, address, complete, mountLastId }), [items, myAddress, address, complete, mountLastId]);

  // Latest own message the other side has seen (row keys use the first id of a photo bundle)
  const peerReadId = conversation?.peerReadId ?? 0;
  const viewedId = useMemo(() => {
    for (let i = rows.length - 1; i >= 0; i--) {
      const row = rows[i];
      if (row.kind === "message" && row.own && (row.message.lastId ?? row.message.id) <= peerReadId) return row.message.id;
    }
    return null;
  }, [rows, peerReadId]);

  return {
    conversationId,
    draftAddress,
    address,
    editing,
    thread,
    rows,
    viewedId,
    busy,
    loadingMore,
    error,
    setError,
    unseen,
    atEnd,
    onAtEndChange,
    loadOlder,
    scrollToEndRef,
    send,
    submitEdit,
    replaceCard,
    startEdit,
    cancelEdit,
    remove,
    shootPhoto,
  };
}
