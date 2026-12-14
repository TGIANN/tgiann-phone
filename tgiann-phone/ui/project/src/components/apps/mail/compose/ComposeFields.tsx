import { useAppDispatch } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { updateCompose } from "@/store/mailSlice";
import type { ComposeDraft } from "@/types/mail";
import { useMailTheme } from "@/components/apps/mail/mailTheme";
import ToField from "@/components/apps/mail/compose/ToField";
import FromField from "@/components/apps/mail/compose/FromField";
import FieldRow from "@/components/apps/mail/compose/FieldRow";

/** To (with address suggestions), From (account picker) and Subject rows of the composer. */
export default function ComposeFields({ draft, subjectMax }: { draft: ComposeDraft; subjectMax: number }) {
  const t = useMailTheme();
  const lang = useLang();
  const dispatch = useAppDispatch();
  return (
    <div className="relative z-10 mt-[calc(var(--u)*12)] shrink-0">
      <ToField value={draft.to} onChange={(to) => dispatch(updateCompose({ to }))} autoFocus={draft.to === ""} />
      <FromField from={draft.from} onChange={(from) => dispatch(updateCompose({ from }))} />
      <FieldRow label={lang("UI_MAIL_SUBJECT_LABEL")} htmlFor="mail-subject">
        <input
          id="mail-subject"
          value={draft.subject}
          maxLength={subjectMax}
          onChange={(e) => dispatch(updateCompose({ subject: e.target.value }))}
          onKeyDown={(e) => e.stopPropagation()}
          spellCheck={false}
          className="min-w-0 flex-1 bg-transparent text-[calc(var(--u)*15)] outline-none"
          style={{ color: t.text }}
        />
      </FieldRow>
    </div>
  );
}
