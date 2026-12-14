import { useStreamerHides } from "@/lib/streamer";
import { formatMoney } from "@/lib/money";
import type { ChatMessage } from "@/types/phone";
import { useLang } from "@/hooks/useLang";
import { formatClock } from "@/lib/format";
import { chatLocationOf } from "@/components/chat/chatLocation";
import { calendarLocale } from "@/components/apps/calendar/calendarFormat";

/** Row date for the "date" theme format: today "16:20", older "Nov 20, 2024" in the phone language. */
export function formatRowDate(time: number): string {
  const d = new Date(time);
  if (d.toDateString() === new Date().toDateString()) return formatClock(time);
  return d.toLocaleDateString(calendarLocale(), { day: "numeric", month: "short", year: "numeric" });
}

/** One-line summary of a conversation's last message. */
export function useConversationPreview(last: ChatMessage | undefined): string {
  const lang = useLang();
  const hidden = useStreamerHides("messages");
  const mediaCount = last?.media?.length ?? 0;
  if (last?.deleted) return lang("UI_MSG_DELETED");
  if (hidden && last) return lang("UI_STREAMER_HIDDEN_MESSAGE");
  if (last?.body) return last.body;
  const attachment = last?.attachment;
  const location = chatLocationOf(attachment);
  if (location) return lang("UI_MSG_PREVIEW_LOCATION", location.label || lang("UI_MSG_LOCATION"));
  if (attachment?.type === "contact") return lang("UI_MSG_PREVIEW_CONTACT", attachment.name);
  if (attachment?.type === "note") return lang("UI_MSG_PREVIEW_NOTE", attachment.title || lang("UI_MSG_NOTE_UNTITLED"));
  if (attachment?.type === "voice") return lang("UI_MSG_PREVIEW_VOICE", attachment.name);
  if (attachment?.type === "gif") return lang("UI_MSG_PREVIEW_GIF");
  if (attachment?.type === "sticker") return lang("UI_MSG_PREVIEW_STICKER");
  if (attachment?.type === "money") return lang(attachment.mode === "request" ? "UI_MONEY_PREVIEW_REQUEST" : "UI_MONEY_PREVIEW_SENT", formatMoney(attachment.amount));
  if (mediaCount > 1) return lang("UI_MSG_PHOTOS", mediaCount);
  if (mediaCount === 1) return lang("UI_MSG_PHOTO");
  return "";
}
