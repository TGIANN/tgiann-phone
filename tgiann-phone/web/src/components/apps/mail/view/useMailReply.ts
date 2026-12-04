import { useAppDispatch } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { openCompose } from "@/store/mailSlice";
import type { Mail } from "@/types/mail";
import { formatMailDate, isAddress, prefixed, quoteBody } from "@/components/apps/mail/mailFormat";
import { useMailLimits } from "@/components/apps/mail/useMailData";

export const SUBJECT_MAX = 100;

/** Reply goes to the other side of the mail (sender, or the recipient of a sent one); script senders have no address to reply to. */
export function useMailReply(mail: Mail | undefined, address: string) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const { maxAttachments, maxMessage } = useMailLimits();
  const target = mail ? (mail.folder === "sent" ? mail.to : mail.sender) : "";
  const canReply = mail !== undefined && isAddress(target) && target.toLowerCase() !== address.toLowerCase();

  const reply = () => {
    if (!mail || !canReply) return;
    const quote = quoteBody(lang("UI_MAIL_QUOTE_HEADER", formatMailDate(mail.time), mail.senderName || mail.sender), mail.message);
    dispatch(openCompose({ from: address, to: target, subject: prefixed(lang("UI_MAIL_RE"), mail.subject).slice(0, SUBJECT_MAX), message: quote.slice(0, maxMessage), attachments: [], replyTo: mail.id }));
  };

  const forward = () => {
    if (!mail) return;
    const header = [lang("UI_MAIL_FWD_HEADER"), lang("UI_MAIL_FWD_FROM", mail.senderName && mail.senderName !== mail.sender ? `${mail.senderName} <${mail.sender}>` : mail.sender), lang("UI_MAIL_FWD_DATE", formatMailDate(mail.time)), lang("UI_MAIL_FWD_SUBJECT", mail.subject), lang("UI_MAIL_FWD_TO", mail.to)].join("\n");
    dispatch(openCompose({ from: address, to: "", subject: prefixed(lang("UI_MAIL_FWD"), mail.subject).slice(0, SUBJECT_MAX), message: `\n\n${header}\n\n${mail.message}`.slice(0, maxMessage), attachments: mail.attachments.slice(0, maxAttachments), replyTo: null }));
  };

  return { canReply, reply, forward };
}
