import store from "@/app/store";
import { mailApi } from "@/components/apps/mail/mailApi";
import { extractCode, looksLikeVerification } from "@/lib/otp/extract";
import { otpStore } from "@/lib/otp/otpStore";
import { OTP_SOURCES, otpSourceOfChat } from "@/lib/otp/otpSources";
import type { ChatMessage } from "@/types/phone";
import type { MailSummary } from "@/types/mail";

interface MailClickData {
  app: "mail";
  id: number;
  address: string;
}

const isMailClick = (data: unknown): data is MailClickData => {
  const d = data as MailClickData | null;
  return d?.app === "mail" && typeof d.id === "number" && typeof d.address === "string";
};

/** Feeds the one-time code suggestions from what arrives on this phone. */
export const otpFeed = {
  /** A live Messenger message (SMS, Kiwitter DM...): only what someone else sent to this phone. */
  chat(app: string, message: ChatMessage) {
    const source = otpSourceOfChat(app);
    if (!source || !message?.body || message.deleted) return;
    const info = OTP_SOURCES[source];
    if (info.ownAddresses?.(store.getState()).includes(message.sender)) return;
    const ref = `${app}:${message.id}`;
    const code = extractCode(message.body);
    if (!code) return otpStore.markSeen(ref);
    otpStore.add({ ref, code, source, sender: message.sender });
    info.onReceive?.(message.sender);
  },

  /** A new mail in one of this phone's inboxes: subject and preview only. */
  mail(mail: MailSummary) {
    if (!mail || mail.folder !== "inbox") return;
    const ref = `mail:${mail.id}`;
    if (otpStore.has(ref)) return;
    const code = extractCode(`${mail.subject}\n${mail.preview}`);
    if (code) otpStore.add({ ref, code, source: "mail", sender: mail.senderName || mail.sender });
    else otpStore.markSeen(ref);
  },

  /** Mail notification: the only signal while Mail was never opened (no live delta then). The subject
   *  may carry the code; otherwise a verification-looking mail is looked up in the first inbox page. */
  notification(data: { app?: string; title?: string; message?: string; clickData?: unknown }) {
    if (data?.app !== "mail" || !isMailClick(data.clickData)) return;
    const { id, address } = data.clickData;
    const ref = `mail:${id}`;
    if (otpStore.has(ref)) return;
    const subject = data.message ?? "";
    const code = extractCode(subject);
    if (code) return otpStore.add({ ref, code, source: "mail", sender: data.title ?? "" });
    if (!looksLikeVerification(subject)) return otpStore.markSeen(ref);
    void mailApi
      .list({ address, folder: "inbox", offset: 0 })
      .then((res) => {
        const mail = res?.mails?.find((m) => m.id === id);
        if (mail) otpFeed.mail(mail);
      })
      .catch(() => {});
  },
};
