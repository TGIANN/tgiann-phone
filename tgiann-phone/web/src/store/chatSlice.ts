import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { ChatConversation, ChatMessage } from "@/types/phone";
import { numberRenamed } from "@/store/numberRenamed";

interface ThreadState {
  items: ChatMessage[];
  hasMore: boolean;
  loaded: boolean;
}

/** Chat state of one messaging app (sms, whatsapp...), keyed by the Messenger app id. */
export interface ChatAppState {
  loaded: boolean;
  /** Own address the snapshot was fetched for. */
  myAddress: string | null;
  conversations: ChatConversation[];
  /** Older conversation pages exist on the server. */
  hasMoreConversations: boolean;
  messages: Record<number, ThreadState>;
  /** Open chat; null = conversation list. */
  activeConversationId: number | null;
  /** Chatting with an address that has no conversation row yet. */
  draftAddress: string | null;
  startChatOpen: boolean;
  /** Own text message being rewritten in the input bar. */
  editing: { messageId: number; body: string } | null;
}

export interface ChatState {
  apps: Record<string, ChatAppState>;
}

export const EMPTY_CHAT_APP: ChatAppState = {
  loaded: false,
  myAddress: null,
  conversations: [],
  hasMoreConversations: false,
  messages: {},
  activeConversationId: null,
  draftAddress: null,
  startChatOpen: false,
  editing: null,
};

const initialState: ChatState = { apps: {} };

/** Pinned conversations first, then the newest activity. */
const byTime = (a: ChatConversation, b: ChatConversation) => Number(b.pinned === true) - Number(a.pinned === true) || b.time - a.time;

/** A new app gets its own arrays: the shared EMPTY_CHAT_APP ones are frozen, and an object added inside a reducer is not a draft. */
const appOf = (s: ChatState, app: string): ChatAppState => {
  if (!s.apps[app]) s.apps[app] = { ...EMPTY_CHAT_APP, conversations: [], messages: {} };
  return s.apps[app];
};

type WithApp<T> = T & { app: string };

const slice = createSlice({
  name: "chat",
  initialState,
  reducers: {
    setConversations: (s, a: PayloadAction<WithApp<{ address: string; conversations: ChatConversation[]; hasMore: boolean }>>) => {
      const app = appOf(s, a.payload.app);
      app.myAddress = a.payload.address;
      app.conversations = [...a.payload.conversations].sort(byTime);
      app.hasMoreConversations = a.payload.hasMore;
      app.loaded = true;
      // A draft opened before the snapshot may already have a conversation
      if (app.draftAddress) {
        const existing = app.conversations.find((c) => c.address === app.draftAddress);
        if (existing) {
          app.activeConversationId = existing.id;
          app.draftAddress = null;
        }
      }
    },
    /** Older conversation page — live pushes may already hold some of these rows. */
    appendConversations: (s, a: PayloadAction<WithApp<{ conversations: ChatConversation[]; hasMore: boolean }>>) => {
      const app = appOf(s, a.payload.app);
      const known = new Set(app.conversations.map((c) => c.id));
      app.conversations.push(...a.payload.conversations.filter((c) => !known.has(c.id)));
      app.conversations.sort(byTime);
      app.hasMoreConversations = a.payload.hasMore;
    },
    setThread: (s, a: PayloadAction<WithApp<{ conversationId: number; messages: ChatMessage[]; hasMore: boolean }>>) => {
      appOf(s, a.payload.app).messages[a.payload.conversationId] = { items: a.payload.messages, hasMore: a.payload.hasMore, loaded: true };
    },
    prependMessages: (s, a: PayloadAction<WithApp<{ conversationId: number; messages: ChatMessage[]; hasMore: boolean }>>) => {
      const thread = appOf(s, a.payload.app).messages[a.payload.conversationId];
      if (!thread) return;
      const known = new Set(thread.items.map((m) => m.id));
      thread.items = [...a.payload.messages.filter((m) => !known.has(m.id)), ...thread.items];
      thread.hasMore = a.payload.hasMore;
    },
    /** New message (own send or live push), appends and bumps the conversation. */
    addMessage: (s, a: PayloadAction<WithApp<{ message: ChatMessage; own: boolean }>>) => {
      const app = appOf(s, a.payload.app);
      const { message, own } = a.payload;
      const thread = app.messages[message.conversationId];
      if (thread && !thread.items.some((m) => m.id === message.id)) {
        thread.items.push(message);
      }
      const existing = app.conversations.find((c) => c.id === message.conversationId);
      const isOpen = app.activeConversationId === message.conversationId;
      if (existing) {
        existing.lastMessage = message;
        existing.time = message.time;
        existing.unread = own || isOpen ? 0 : existing.unread + 1;
      } else {
        app.conversations.push({
          id: message.conversationId,
          address: own ? (app.draftAddress ?? message.sender) : message.sender,
          lastMessage: message,
          unread: own || isOpen ? 0 : 1,
          time: message.time,
        });
      }
      app.conversations.sort(byTime);
    },
    /** Edited or deleted message (own action or live push): swap it in place. */
    updateMessage: (s, a: PayloadAction<WithApp<{ message: ChatMessage }>>) => {
      const app = appOf(s, a.payload.app);
      const { message } = a.payload;
      const thread = app.messages[message.conversationId];
      if (thread) {
        const i = thread.items.findIndex((m) => m.id === message.id);
        if (i !== -1) thread.items[i] = message;
      }
      const conversation = app.conversations.find((c) => c.id === message.conversationId);
      if (conversation?.lastMessage?.id === message.id) conversation.lastMessage = message;
    },
    setEditing: (s, a: PayloadAction<WithApp<{ editing: { messageId: number; body: string } | null }>>) => {
      appOf(s, a.payload.app).editing = a.payload.editing;
    },
    /** The other member read up to `readId` (live "Viewed" marker). */
    setPeerRead: (s, a: PayloadAction<WithApp<{ conversationId: number; readId: number }>>) => {
      const conversation = appOf(s, a.payload.app).conversations.find((c) => c.id === a.payload.conversationId);
      if (conversation && (conversation.peerReadId ?? 0) < a.payload.readId) conversation.peerReadId = a.payload.readId;
    },
    markConversationRead: (s, a: PayloadAction<WithApp<{ conversationId: number }>>) => {
      const conversation = appOf(s, a.payload.app).conversations.find((c) => c.id === a.payload.conversationId);
      if (conversation) conversation.unread = 0;
    },
    openConversation: (s, a: PayloadAction<WithApp<{ conversationId: number }>>) => {
      const app = appOf(s, a.payload.app);
      app.activeConversationId = a.payload.conversationId;
      app.draftAddress = null;
      app.startChatOpen = false;
    },
    /** Start chatting with an address that may not have a conversation yet. */
    openDraft: (s, a: PayloadAction<WithApp<{ address: string }>>) => {
      const app = appOf(s, a.payload.app);
      const existing = app.conversations.find((c) => c.address === a.payload.address);
      if (existing) {
        app.activeConversationId = existing.id;
        app.draftAddress = null;
      } else {
        app.activeConversationId = null;
        app.draftAddress = a.payload.address;
      }
      app.startChatOpen = false;
    },
    setConversationMuted: (s, a: PayloadAction<WithApp<{ conversationId: number; mutedUntil: number | undefined }>>) => {
      const conversation = appOf(s, a.payload.app).conversations.find((c) => c.id === a.payload.conversationId);
      if (conversation) conversation.mutedUntil = a.payload.mutedUntil;
    },
    setConversationPinned: (s, a: PayloadAction<WithApp<{ conversationId: number; pinned: boolean }>>) => {
      const app = appOf(s, a.payload.app);
      const conversation = app.conversations.find((c) => c.id === a.payload.conversationId);
      if (!conversation) return;
      conversation.pinned = a.payload.pinned || undefined;
      app.conversations.sort(byTime);
    },
    removeConversation: (s, a: PayloadAction<WithApp<{ conversationId: number }>>) => {
      const app = appOf(s, a.payload.app);
      app.conversations = app.conversations.filter((c) => c.id !== a.payload.conversationId);
      delete app.messages[a.payload.conversationId];
    },
    closeChat: (s, a: PayloadAction<{ app: string }>) => {
      const app = appOf(s, a.payload.app);
      app.activeConversationId = null;
      app.draftAddress = null;
      app.editing = null;
    },
    setStartChatOpen: (s, a: PayloadAction<WithApp<{ open: boolean }>>) => {
      appOf(s, a.payload.app).startChatOpen = a.payload.open;
    },
    /** SIM swap etc., the visible message set of every app changed. */
    invalidateChat: () => initialState,
  },
  extraReducers: (b) => {
    // only Messages addresses are phone numbers (the job line tab shows labels)
    b.addCase(numberRenamed, (s, a) => {
      const sms = s.apps.sms;
      if (!sms) return;
      const { old, new: next } = a.payload;
      for (const c of sms.conversations) {
        if (c.address === old) c.address = next;
        if (c.lastMessage?.sender === old) c.lastMessage.sender = next;
      }
      for (const thread of Object.values(sms.messages)) for (const m of thread.items) if (m.sender === old) m.sender = next;
      if (sms.draftAddress === old) sms.draftAddress = next;
      if (sms.myAddress === old) sms.myAddress = next;
    });
  },
});

export const {
  setConversations,
  appendConversations,
  setThread,
  prependMessages,
  addMessage,
  updateMessage,
  setConversationMuted,
  setConversationPinned,
  removeConversation,
  setEditing,
  markConversationRead,
  setPeerRead,
  openConversation,
  openDraft,
  closeChat,
  setStartChatOpen,
  invalidateChat,
} = slice.actions;
export default slice.reducer;
