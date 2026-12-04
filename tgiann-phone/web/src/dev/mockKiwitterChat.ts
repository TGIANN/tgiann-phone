import store from "@/app/store";
import type { ChatConversation, ChatMessage } from "@/types/phone";

/** Kiwitter DMs in browser mode: 4 conversations (one request), threads per conversation, send lands in the open one. */
const MIN = 60_000;
const now = Date.now();

export const MOCK_KIWITTER_OWN_ADDRESS = "kiwitter:1";

const threads: Record<number, ChatMessage[]> = {};
const conversations: ChatConversation[] = [];
let nextMessageId = 1;
let nextConversationId = 101;
let devCounter = 0;

function push(conversationId: number, sender: string, body: string, time = Date.now()): ChatMessage {
  const message: ChatMessage = { id: nextMessageId++, conversationId, sender, body, time };
  (threads[conversationId] ??= []).push(message);
  const conversation = conversations.find((c) => c.id === conversationId);
  if (conversation) {
    conversation.lastMessage = message;
    conversation.time = time;
  }
  return message;
}

function seed(address: string, lines: [boolean, string][], ageMin: number, unread: number, request = false) {
  const id = nextConversationId++;
  conversations.push({ id, address, unread, time: 0, request });
  lines.forEach(([own, body], i) => push(id, own ? MOCK_KIWITTER_OWN_ADDRESS : address, body, now - (ageMin - i * 2) * MIN));
  const conversation = conversations.find((c) => c.id === id);
  if (conversation) conversation.peerReadId = threads[id]?.[threads[id].length - 1]?.id;
}

seed("kiwitter:2", [[false, "Brakes are done, come pick it up"], [true, "On my way"], [false, "Bring coffee #deal"]], 12, 1);
seed("kiwitter:3", [[false, "Are you coming to the meet on Friday?"], [true, "Wouldn't miss it"]], 300, 0);
seed("kiwitter:4", [[true, "Loved your night shots"], [false, "Thanks! Vinewood hills after midnight"], [false, "I can send you the spot"]], 1500, 2);
seed("kiwitter:5", [[false, "Hey, saw your car at the pier. Selling it?"]], 40, 1, true);

const activeConversation = () => store.getState().chat.apps.kiwitter?.activeConversationId ?? null;

export function mockKiwitterConversations() {
  const list = conversations.map((c) => ({ ...c })).sort((a, b) => b.time - a.time);
  return { ok: true, address: MOCK_KIWITTER_OWN_ADDRESS, conversations: list, hasMore: false };
}

export function mockKiwitterMessages() {
  const id = activeConversation();
  return { ok: true, messages: id === null ? [] : [...(threads[id] ?? [])], hasMore: false };
}

/** Own send into the open conversation (or a new one for a draft); replying accepts a request. */
export function mockKiwitterSend() {
  const chat = store.getState().chat.apps.kiwitter;
  let id = chat?.activeConversationId ?? null;
  if (id === null) {
    id = nextConversationId++;
    conversations.push({ id, address: chat?.draftAddress ?? "kiwitter:2", unread: 0, time: Date.now() });
  }
  const conversation = conversations.find((c) => c.id === id);
  if (conversation?.request) conversation.request = false;
  return { ok: true, message: push(id, MOCK_KIWITTER_OWN_ADDRESS, "Sent from the browser mock") };
}

export function mockKiwitterDmRequest(conversationId: number, action: "accept" | "decline") {
  const conversation = conversations.find((c) => c.id === conversationId);
  if (!conversation) return { ok: false, error: "UI_SOCIAL_MSG_NOT_FOUND" };
  conversation.request = false;
  if (action === "decline") conversation.declined = true;
  return { ok: true };
}

/** Dev: a stranger opens a new request conversation. */
export function mockKiwitterIncomingRequest() {
  devCounter += 1;
  const id = nextConversationId++;
  conversations.push({ id, address: "kiwitter:3", unread: 1, time: Date.now(), request: true });
  push(id, "kiwitter:3", `Quick question about the meet, part ${devCounter}`);
  return mockKiwitterConversations();
}

/** Dev: the other side writes in the newest accepted conversation. */
export function mockKiwitterIncomingMessage(): ChatMessage | null {
  const target = [...conversations].sort((a, b) => b.time - a.time).find((c) => !c.request && !c.declined);
  if (!target) return null;
  devCounter += 1;
  return push(target.id, target.address, `New message ${devCounter}`);
}
