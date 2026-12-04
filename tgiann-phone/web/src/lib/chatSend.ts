import { fetchNui } from "@/lib/nui";
import store from "@/app/store";
import { addMessage, openConversation } from "@/store/chatSlice";
import { addNotification } from "@/store/notifSlice";
import { getAppMeta } from "@/lib/apps";
import { CHAT_SCREENS } from "@/lib/chatApps";
import { playMessageSent } from "@/lib/sound";
import type { ChatAttachment, ChatMessage, ChatSendResult } from "@/types/phone";

export interface ChatSendData {
  conversationId?: number;
  /** New chat target when there is no conversation yet. */
  to?: string;
  body?: string;
  media?: string[];
  attachment?: ChatAttachment;
}

/** A refusal with a lang key (blocked, request declined...) shows as a banner of the app. */
export function toastError(app: string, error: string) {
  const dict = store.getState().lang.dict;
  const screen = CHAT_SCREENS[app] ?? app;
  store.dispatch(addNotification({ app: screen, title: getAppMeta(screen).label, message: dict[error] ?? dict.UI_MSG_SEND_FAILED ?? error }));
}

let mockSeq = 10_000;

/** Browser mode: the mocked answer carries what was actually sent. */
function echoMock(data: ChatSendData, mock?: ChatSendResult): ChatSendResult | undefined {
  if (!mock?.message) return mock;
  const message: ChatMessage = { ...mock.message, id: ++mockSeq, body: data.body, media: data.media, attachment: data.attachment, time: Date.now() };
  if (data.conversationId !== undefined) message.conversationId = data.conversationId;
  return { ...mock, message };
}

/** Sends through the Messenger bridge and lands the result in the store (usable from anywhere: chat screen, camera capture callback).
 *  `error` = the server's refusal key, already shown as a banner. */
export async function sendChatResult(app: string, data: ChatSendData, mock?: ChatSendResult): Promise<{ message: ChatMessage | null; error?: string }> {
  const res = await fetchNui<ChatSendResult>("chatSend", { app, ...data }, { mockData: __PHONE_MOCK__ ? echoMock(data, mock) : mock, mockDelay: 200 }).catch(() => null);
  if (!res?.ok || !res.message) {
    if (res?.error) toastError(app, res.error);
    return { message: null, error: res?.error };
  }
  playMessageSent();
  store.dispatch(addMessage({ app, message: res.message, own: true }));
  if (data.conversationId === undefined) store.dispatch(openConversation({ app, conversationId: res.message.conversationId }));
  return { message: res.message };
}

export async function sendChat(app: string, data: ChatSendData, mock?: ChatSendResult): Promise<ChatMessage | null> {
  return (await sendChatResult(app, data, mock)).message;
}
