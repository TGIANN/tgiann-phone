import { ArchiveRestore, Mail as MailIcon, MailOpen, MoreHorizontal, Trash2 } from "lucide-react";
import { useAppDispatch } from "@/app/hooks";
import Tooltip from "@/components/Tooltip";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useLang } from "@/hooks/useLang";
import type { MailSummary } from "@/types/mail";
import { deleteMails, restoreMails, setMailsRead } from "@/components/apps/mail/mailActions";
import { useMailTheme } from "@/components/apps/mail/mailTheme";
import { useMailLimits } from "@/components/apps/mail/useMailData";

interface MailRowMenuProps {
  mail: MailSummary;
  address: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Permanent deletes ask first. */
  onDeleteForever: (mail: MailSummary) => void;
}

/** Row "…" (hover) / right-click menu: read state, trash or restore, permanent delete. */
export default function MailRowMenu({ mail, address, open, onOpenChange, onDeleteForever }: MailRowMenuProps) {
  const t = useMailTheme();
  const lang = useLang();
  const dispatch = useAppDispatch();
  const { trash } = useMailLimits();
  const inTrash = mail.folder === "trash";
  const permanent = inTrash || !trash;

  return (
    <DropdownMenu modal={false} open={open} onOpenChange={onOpenChange}>
      <Tooltip label={lang("UI_MAIL_MORE")} side="left" className="inline-flex shrink-0">
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={lang("UI_MAIL_MORE")}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
            className="flex size-[calc(var(--u)*26)] cursor-pointer items-center justify-center rounded-full opacity-0 outline-none transition duration-150 group-hover:opacity-100 group-focus-within:opacity-100 hover:bg-[var(--mail-hover)] focus-visible:opacity-100 data-[state=open]:opacity-100"
            style={{ color: t.muted, background: t.field }}
          >
            <MoreHorizontal className="size-[calc(var(--u)*16)]" strokeWidth={2.2} />
          </button>
        </DropdownMenuTrigger>
      </Tooltip>
      <DropdownMenuContent theme="mail" align="end" animated onClick={(e) => e.stopPropagation()}>
        {!inTrash && mail.folder === "inbox" && (
          <DropdownMenuItem onSelect={() => setMailsRead(dispatch, address, [mail.id], !mail.read)}>
            {mail.read ? <MailIcon strokeWidth={1.9} /> : <MailOpen strokeWidth={1.9} />}
            {lang(mail.read ? "UI_MAIL_MARK_UNREAD" : "UI_MAIL_MARK_READ")}
          </DropdownMenuItem>
        )}
        {inTrash && (
          <DropdownMenuItem onSelect={() => restoreMails(dispatch, address, [mail.id])}>
            <ArchiveRestore strokeWidth={1.9} />
            {lang("UI_MAIL_RESTORE")}
          </DropdownMenuItem>
        )}
        {mail.folder !== "sent" && <DropdownMenuSeparator />}
        <DropdownMenuItem danger onSelect={() => (permanent ? onDeleteForever(mail) : deleteMails(dispatch, address, [mail.id]))}>
          <Trash2 strokeWidth={1.9} />
          {lang(permanent ? "UI_MAIL_DELETE_FOREVER" : "UI_MAIL_MOVE_TO_TRASH")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
