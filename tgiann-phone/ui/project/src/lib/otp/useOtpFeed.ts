import { useNuiEvent } from "fivem-nui-react";
import { otpFeed } from "@/lib/otp/otpFeed";
import type { ChatMessage } from "@/types/phone";
import type { MailDelta } from "@/types/mail";

/** Watches incoming chat messages (SMS, Kiwitter DMs), mail deltas and mail notifications for one-time codes (whatever app is open). */
export function useOtpFeed() {
  useNuiEvent<{ app: string; message: ChatMessage }>("chatMessage", (data) => {
    if (data?.app && data.message) otpFeed.chat(data.app, data.message);
  });
  useNuiEvent<MailDelta>("mailDelta", (delta) => {
    if (delta?.type === "new" && delta.mail) otpFeed.mail(delta.mail);
  });
  useNuiEvent<{ app?: string; title?: string; message?: string; clickData?: unknown }>("addNotification", (data) => {
    if (data) otpFeed.notification(data);
  });
}
