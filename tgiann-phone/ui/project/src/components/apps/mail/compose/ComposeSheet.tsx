import { useState, type CSSProperties } from "react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { useIsAppPreview } from "@/lib/appPreview";
import Dialog from "@/components/Dialog";
import MediaPickerSheet from "@/components/MediaPickerSheet";
import { closeCompose, updateCompose } from "@/store/mailSlice";
import { sendMail } from "@/components/apps/mail/mailActions";
import { useMailTheme } from "@/components/apps/mail/mailTheme";
import { EMAIL_RE } from "@/components/apps/mail/mailFormat";
import { useMailLimits } from "@/components/apps/mail/useMailData";
import { SUBJECT_MAX } from "@/components/apps/mail/view/useMailReply";
import { PillButton } from "@/components/apps/mail/parts";
import ComposeFields from "@/components/apps/mail/compose/ComposeFields";
import ComposeBottomBar from "@/components/apps/mail/compose/ComposeBottomBar";

/** New message / reply / forward as a full-height page sheet over the mail stack. The draft lives in the store (survives the app switcher). */
export default function ComposeSheet() {
  const t = useMailTheme();
  const lang = useLang();
  const dispatch = useAppDispatch();
  const preview = useIsAppPreview();
  const stored = useAppSelector((s) => s.mail.compose);
  const [last, setLast] = useState(stored);
  if (stored && stored !== last) setLast(stored);
  const draft = stored ?? last;
  const { maxAttachments, maxMessage } = useMailLimits();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [picking, setPicking] = useState(false);
  if (!draft) return null;

  const to = draft.to.trim();
  const hasContent = draft.message.trim().length > 0 || draft.attachments.length > 0;
  const canSend = !busy && EMAIL_RE.test(to) && hasContent && draft.subject.length <= SUBJECT_MAX && draft.message.length <= maxMessage;
  const dirty = to.length > 0 || draft.subject.trim().length > 0 || hasContent;

  const cancel = () => (dirty ? setConfirmDiscard(true) : dispatch(closeCompose()));
  const send = () => {
    if (!canSend) return;
    setBusy(true);
    sendMail(dispatch, draft)
      .then((res) => {
        if (res.ok) dispatch(closeCompose());
        else setError(res.error ?? "UI_MAIL_ERR_FAILED");
      })
      .finally(() => setBusy(false));
  };

  return (
    <div className="absolute inset-0 flex flex-col" style={{ background: t.sheet }}>
      <div className="relative flex h-[calc(var(--u)*44)] shrink-0 items-center justify-between px-[calc(var(--u)*16)]" style={{ marginTop: "calc(var(--u) * 60)" }}>
        <button
          type="button"
          onClick={cancel}
          className="h-[calc(var(--u)*38)] cursor-pointer rounded-full px-[calc(var(--u)*12)] text-[calc(var(--u)*16)] outline-none transition duration-150 hover:bg-[var(--mail-hover)] active:scale-96"
          style={{ color: t.accent, "--mail-hover": t.hover } as CSSProperties}
        >
          {lang("UI_MAIL_CANCEL")}
        </button>
        <p className="pointer-events-none absolute left-1/2 max-w-[calc(var(--u)*170)] truncate text-center text-[calc(var(--u)*17)] leading-[calc(var(--u)*22)] font-semibold -translate-x-1/2" style={{ color: t.text }}>
          {draft.subject.trim() || lang(draft.replyTo !== null ? "UI_MAIL_REPLY" : "UI_MAIL_NEW_MESSAGE")}
        </p>
        <PillButton label={lang("UI_MAIL_SEND")} onPress={send} disabled={!canSend} busy={busy} className="h-[calc(var(--u)*38)] px-[calc(var(--u)*18)] text-[calc(var(--u)*16)]" />
      </div>
      <ComposeFields draft={draft} subjectMax={SUBJECT_MAX} />
      <textarea
        value={draft.message}
        onChange={(e) => dispatch(updateCompose({ message: e.target.value }))}
        onKeyDown={(e) => e.stopPropagation()}
        placeholder={lang("UI_MAIL_BODY_PLACEHOLDER")}
        aria-label={lang("UI_MAIL_BODY_PLACEHOLDER")}
        maxLength={maxMessage}
        className="ph-scroll min-h-0 w-full flex-1 resize-none bg-transparent px-[calc(var(--u)*20)] py-[calc(var(--u)*14)] text-[calc(var(--u)*16)] leading-[1.5] outline-none"
        style={{ color: t.text }}
      />
      <ComposeBottomBar attachments={draft.attachments} max={maxAttachments} length={draft.message.length} maxLength={maxMessage} onAdd={() => setPicking(true)} onRemove={(i) => dispatch(updateCompose({ attachments: draft.attachments.filter((_, j) => j !== i) }))} />
      <MediaPickerSheet
        open={picking && !preview}
        onClose={() => setPicking(false)}
        max={Math.max(1, maxAttachments - draft.attachments.length)}
        theme="mail"
        onDone={(urls) => {
          setPicking(false);
          dispatch(updateCompose({ attachments: [...draft.attachments, ...urls].slice(0, maxAttachments) }));
        }}
      />
      <Dialog
        open={confirmDiscard}
        theme="mail"
        title={lang("UI_MAIL_DISCARD_TITLE")}
        message={lang("UI_MAIL_DISCARD_MSG")}
        onClose={() => setConfirmDiscard(false)}
        actions={[
          { label: lang("UI_MAIL_KEEP_EDITING"), onPress: () => setConfirmDiscard(false), bold: true },
          {
            label: lang("UI_MAIL_DISCARD"),
            danger: true,
            onPress: () => {
              setConfirmDiscard(false);
              dispatch(closeCompose());
            },
          },
        ]}
      />
      <Dialog open={error !== null} theme="mail" title={lang("UI_MAIL_SEND_FAILED")} message={error ? lang(error) : undefined} onClose={() => setError(null)} actions={[{ label: lang("UI_MAIL_OK"), onPress: () => setError(null), bold: true }]} />
    </div>
  );
}
