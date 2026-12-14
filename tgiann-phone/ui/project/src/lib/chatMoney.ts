import { fetchNui } from "@/lib/nui";
import store from "@/app/store";
import { addMessage, openConversation, updateMessage } from "@/store/chatSlice";
import { playMessageSent } from "@/lib/sound";
import { toastError } from "@/lib/chatSend";
import type { ChatMessage } from "@/types/phone";

interface MoneyResult {
  ok: boolean;
  error?: string;
  message?: ChatMessage;
}

/** Sends money at once ("send") or posts a request the other side pays from the card ("request"). */
export async function sendMoneyCard(app: string, data: { conversationId?: number; to?: string; mode: "send" | "request"; amount: number; note?: string }): Promise<boolean> {
  const { mode, ...rest } = data;
  const mock: MoneyResult = { ok: true, message: { id: Date.now(), conversationId: data.conversationId ?? 1, sender: "me", time: Date.now(), attachment: { type: "money", mode, status: mode === "send" ? "paid" : "pending", amount: data.amount, note: data.note } } };
  const res = await fetchNui<MoneyResult>(mode === "send" ? "smsMoneySend" : "smsMoneyRequest", rest, { mockData: mock, mockDelay: 300 }).catch(() => null);
  if (!res?.ok) {
    toastError(app, res?.error ?? "UI_MONEY_FAILED");
    return false;
  }
  playMessageSent();
  // ok without a card: the money moved but the message could not be written, the sheet still closes
  if (!res.message) return true;
  store.dispatch(addMessage({ app, message: res.message, own: true }));
  if (data.conversationId === undefined) store.dispatch(openConversation({ app, conversationId: res.message.conversationId }));
  return true;
}

/** Pay / decline a request (asked side) or cancel it (asking side). */
export async function answerMoneyCard(app: string, message: ChatMessage, action: "pay" | "decline" | "cancel"): Promise<boolean> {
  const card = message.attachment?.type === "money" ? message.attachment : null;
  if (!card) return false;
  const status = action === "pay" ? "paid" : action === "decline" ? "declined" : "cancelled";
  const mock: MoneyResult = { ok: true, message: { ...message, attachment: { ...card, status } } };
  const res = await fetchNui<MoneyResult>("smsMoneyAnswer", { messageId: message.id, action }, { mockData: mock, mockDelay: 300 }).catch(() => null);
  if (!res?.ok || !res.message) {
    toastError(app, res?.error ?? "UI_MONEY_FAILED");
    return false;
  }
  store.dispatch(updateMessage({ app, message: res.message }));
  return true;
}
