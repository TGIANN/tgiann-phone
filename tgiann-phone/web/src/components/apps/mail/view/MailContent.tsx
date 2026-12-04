import { useState } from "react";
import Avatar from "@/components/Avatar";
import { useLang } from "@/hooks/useLang";
import { useProfilePhoto } from "@/hooks/useContactName";
import type { Mail } from "@/types/mail";
import { mailApi } from "@/components/apps/mail/mailApi";
import { useMailTheme } from "@/components/apps/mail/mailTheme";
import { formatMailDate, isAddress } from "@/components/apps/mail/mailFormat";
import { personName, useMailContacts } from "@/components/apps/mail/useMailContacts";
import MailAttachments from "@/components/apps/mail/view/MailAttachments";
import { PillButton } from "@/components/apps/mail/parts";

const ACTION_COOLDOWN_MS = 1200;

/** Subject, sender block, body with its line breaks, photos and the script's action buttons. */
export default function MailContent({ mail, address }: { mail: Mail; address: string }) {
  const t = useMailTheme();
  const lang = useLang();
  const people = useMailContacts();
  const [pressed, setPressed] = useState<number | null>(null);
  const sender = personName(people, mail.sender, mail.senderName);
  const showAddress = isAddress(mail.sender) && sender !== mail.sender;
  const accountAvatar = useProfilePhoto(isAddress(mail.sender) ? mail.sender : null);
  const avatar = people.get(mail.sender.toLowerCase())?.avatarUrl || accountAvatar;

  const runAction = (index: number) => {
    if (pressed !== null) return;
    setPressed(index);
    mailApi.action(address, mail.id, index).catch(() => {});
    window.setTimeout(() => setPressed(null), ACTION_COOLDOWN_MS);
  };

  return (
    <article className="flex flex-col gap-[calc(var(--u)*18)] px-[calc(var(--u)*20)]">
      <h1 className="text-[calc(var(--u)*24)] leading-[1.2] font-bold tracking-[-0.01em] break-words select-text" style={{ color: t.text }}>
        {mail.subject.trim() || lang("UI_MAIL_NO_SUBJECT")}
      </h1>
      <header className="flex items-start gap-[calc(var(--u)*12)]">
        <Avatar src={avatar} name={sender} initialSize={18} className="size-[calc(var(--u)*44)] shrink-0" />
        <div className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*2)]">
          <div className="flex items-baseline gap-[calc(var(--u)*8)]">
            <span className="min-w-0 flex-1 truncate text-[calc(var(--u)*16)] leading-[calc(var(--u)*21)] font-semibold" style={{ color: t.text }}>
              {sender}
            </span>
            <span className="shrink-0 text-[calc(var(--u)*12)] tabular-nums" style={{ color: t.muted }}>
              {formatMailDate(mail.time)}
            </span>
          </div>
          {showAddress && (
            <span className="truncate text-[calc(var(--u)*13)] leading-[calc(var(--u)*17)] select-text" style={{ color: t.muted }}>
              {mail.sender}
            </span>
          )}
          <span className="truncate text-[calc(var(--u)*13)] leading-[calc(var(--u)*17)]" style={{ color: t.muted }}>
            {lang("UI_MAIL_TO_LINE", personName(people, mail.to))}
          </span>
        </div>
      </header>
      <div className="h-px" style={{ background: t.divider }} />
      <p className="text-[calc(var(--u)*16)] leading-[1.5] break-words whitespace-pre-wrap select-text" style={{ color: t.text }}>
        {mail.message}
      </p>
      <MailAttachments urls={mail.attachments} mailId={mail.id} time={mail.time} />
      {mail.actions.length > 0 && (
        <div className="flex flex-col gap-[calc(var(--u)*10)]">
          {mail.actions.map((action) => (
            <PillButton key={action.index} label={action.label} onPress={() => runAction(action.index)} busy={pressed === action.index} disabled={pressed !== null} className="h-[calc(var(--u)*48)] w-full px-[calc(var(--u)*18)] text-[calc(var(--u)*16)]" />
          ))}
        </div>
      )}
    </article>
  );
}
