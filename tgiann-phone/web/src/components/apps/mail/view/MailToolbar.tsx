import { useState } from "react";
import { ArchiveRestore, Forward, Mail as MailIcon, Reply, Trash2 } from "lucide-react";
import { useAppDispatch } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import Dialog from "@/components/Dialog";
import { popMailView } from "@/store/mailSlice";
import type { Mail } from "@/types/mail";
import { deleteMails, restoreMails, setMailsRead } from "@/components/apps/mail/mailActions";
import { useMailTheme } from "@/components/apps/mail/mailTheme";
import { useMailLimits } from "@/components/apps/mail/useMailData";
import { useMailReply } from "@/components/apps/mail/view/useMailReply";
import { ToolButton } from "@/components/apps/mail/parts";

/** Floating toolbar under an open mail: trash / restore, mark unread, reply, forward. */
export default function MailToolbar({ mail, address }: { mail: Mail; address: string }) {
  const t = useMailTheme();
  const lang = useLang();
  const dispatch = useAppDispatch();
  const { trash } = useMailLimits();
  const { canReply, reply, forward } = useMailReply(mail, address);
  const [confirm, setConfirm] = useState(false);
  const inTrash = mail.folder === "trash";
  const permanent = inTrash || !trash;

  const remove = () => (permanent ? setConfirm(true) : deleteMails(dispatch, address, [mail.id]));
  const markUnread = () => {
    setMailsRead(dispatch, address, [mail.id], false);
    dispatch(popMailView());
  };

  return (
    <>
      <div className="absolute inset-x-0 bottom-[calc(var(--u)*30)] z-20 flex justify-center">
        <div className="flex items-center gap-[calc(var(--u)*6)] rounded-full p-[calc(var(--u)*4)]" style={{ background: t.button, boxShadow: t.buttonShadow }}>
          {inTrash && <ToolButton icon={ArchiveRestore} label={lang("UI_MAIL_RESTORE")} onPress={() => restoreMails(dispatch, address, [mail.id])} />}
          <ToolButton icon={Trash2} label={lang(permanent ? "UI_MAIL_DELETE_FOREVER" : "UI_MAIL_MOVE_TO_TRASH")} onPress={remove} danger={permanent} />
          {mail.folder === "inbox" && <ToolButton icon={MailIcon} label={lang("UI_MAIL_MARK_UNREAD")} onPress={markUnread} />}
          {!inTrash && <ToolButton icon={Reply} label={lang(canReply ? "UI_MAIL_REPLY" : "UI_MAIL_REPLY_UNAVAILABLE")} onPress={reply} disabled={!canReply} />}
          {!inTrash && <ToolButton icon={Forward} label={lang("UI_MAIL_FORWARD")} onPress={forward} />}
        </div>
      </div>
      <Dialog
        open={confirm}
        theme="mail"
        title={lang("UI_MAIL_DELETE_FOREVER_TITLE")}
        message={lang("UI_MAIL_DELETE_FOREVER_MSG")}
        onClose={() => setConfirm(false)}
        actions={[
          { label: lang("UI_MAIL_CANCEL"), onPress: () => setConfirm(false) },
          {
            label: lang("UI_MAIL_DELETE"),
            danger: true,
            bold: true,
            onPress: () => {
              setConfirm(false);
              deleteMails(dispatch, address, [mail.id]);
            },
          },
        ]}
      />
    </>
  );
}
