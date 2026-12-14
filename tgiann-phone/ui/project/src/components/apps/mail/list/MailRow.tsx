import { useState, type CSSProperties } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronRight, MousePointerClick, Paperclip } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { useAnim } from "@/lib/anim";
import type { MailSummary } from "@/types/mail";
import { useMailTheme } from "@/components/apps/mail/mailTheme";
import { formatMailListTime } from "@/components/apps/mail/mailFormat";
import MailRowMenu from "@/components/apps/mail/list/MailRowMenu";

export const MAIL_ROW_H = 98;

interface MailRowProps {
  mail: MailSummary;
  address: string;
  /** Resolved sender (inbox, trash) or "To: recipient" (sent). */
  name: string;
  onOpen: () => void;
  onDeleteForever: (mail: MailSummary) => void;
  divider: boolean;
}

/** Mail row: unread dot, sender + time, subject, two preview lines; hover "…" or right click for quick actions. */
export default function MailRow({ mail, address, name, onOpen, onDeleteForever, divider }: MailRowProps) {
  const t = useMailTheme();
  const lang = useLang();
  const anim = useAnim();
  const locale = useAppSelector((s) => s.lang.current) ?? undefined;
  const [menuOpen, setMenuOpen] = useState(false);
  const unread = !mail.read && mail.folder === "inbox";
  const subject = mail.subject.trim() || lang("UI_MAIL_NO_SUBJECT");

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen();
        }
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        setMenuOpen(true);
      }}
      className="group relative flex cursor-pointer gap-[calc(var(--u)*6)] rounded-[calc(var(--u)*14)] py-[calc(var(--u)*12)] pr-[calc(var(--u)*12)] pl-[calc(var(--u)*4)] outline-none transition duration-150 hover:bg-[var(--mail-hover)] active:opacity-70"
      style={{ "--mail-hover": t.hover } as CSSProperties}
    >
      <span className="flex w-[calc(var(--u)*14)] shrink-0 justify-center pt-[calc(var(--u)*6)]">
        <AnimatePresence initial={false}>
          {unread && <motion.span key="dot" {...anim.mailDot} className="size-[calc(var(--u)*10)] rounded-full" style={{ background: t.accent }} />}
        </AnimatePresence>
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*2)]">
        <span className="flex items-center gap-[calc(var(--u)*6)]">
          <span className="min-w-0 flex-1 truncate text-[calc(var(--u)*16)] leading-[calc(var(--u)*21)]" style={{ color: t.text, fontWeight: unread ? 700 : 600 }}>
            {name}
          </span>
          {mail.hasActions && <MousePointerClick aria-label={lang("UI_MAIL_HAS_ACTIONS")} className="size-[calc(var(--u)*14)] shrink-0" strokeWidth={2} style={{ color: t.muted }} />}
          {mail.hasAttachments && <Paperclip aria-label={lang("UI_MAIL_HAS_ATTACHMENTS")} className="size-[calc(var(--u)*14)] shrink-0" strokeWidth={2} style={{ color: t.muted }} />}
          <span className="shrink-0 text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)] tabular-nums" style={{ color: unread ? t.accent : t.muted }}>
            {formatMailListTime(mail.time, lang("UI_MAIL_YESTERDAY"), locale)}
          </span>
          <ChevronRight className="size-[calc(var(--u)*14)] shrink-0" strokeWidth={2.4} style={{ color: t.faint }} />
        </span>
        <span className="flex items-center gap-[calc(var(--u)*6)]">
          <span className="min-w-0 flex-1 truncate text-[calc(var(--u)*14)] leading-[calc(var(--u)*19)]" style={{ color: t.text, fontWeight: unread ? 600 : 400 }}>
            {subject}
          </span>
          <MailRowMenu mail={mail} address={address} open={menuOpen} onOpenChange={setMenuOpen} onDeleteForever={onDeleteForever} />
        </span>
        <span className="line-clamp-2 text-[calc(var(--u)*14)] leading-[calc(var(--u)*19)] break-words" style={{ color: t.muted }}>
          {mail.preview || lang("UI_MAIL_NO_PREVIEW")}
        </span>
      </span>
      {divider && <span className="pointer-events-none absolute right-[calc(var(--u)*4)] bottom-[calc(var(--u)*-1)] left-[calc(var(--u)*24)] h-px" style={{ background: t.divider }} />}
    </div>
  );
}
