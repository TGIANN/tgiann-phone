import { useState } from "react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setDraftNote } from "@/store/billingSlice";
import { useLang } from "@/hooks/useLang";
import { useSheetFocus } from "@/hooks/useSheetFocus";
import Sheet, { SHEET_TITLE_H } from "@/components/Sheet";
import { BANK, BANK_ICONS } from "@/components/apps/bank/bankIcons";
import { GreenButton } from "@/components/apps/bank/fields";

const NOTE_MAX = 200;

/** Mounted with the sheet so every open starts from the draft's note. */
function NoteBody({ onClose }: { onClose: () => void }) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const initial = useAppSelector((s) => s.billing.draft.note);
  const [text, setText] = useState(initial);
  const inputRef = useSheetFocus<HTMLTextAreaElement>(true);

  const done = () => {
    dispatch(setDraftNote(text.trim()));
    onClose();
  };

  return (
    <div className="flex flex-col px-[calc(var(--u)*16)] pb-[calc(var(--u)*40)]" style={{ paddingTop: `calc(var(--u) * ${SHEET_TITLE_H})` }}>
      <textarea
        ref={inputRef}
        rows={4}
        maxLength={NOTE_MAX}
        value={text}
        onChange={(e) => setText(e.target.value.slice(0, NOTE_MAX))}
        placeholder={lang("UI_BILLING_NOTE_PLACEHOLDER")}
        className="ph-scroll w-full resize-none rounded-[calc(var(--u)*14)] border border-[rgba(255,255,255,0.1)] bg-[#171717] px-[calc(var(--u)*14)] py-[calc(var(--u)*12)] text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] text-white outline-none transition-colors duration-150 placeholder:text-[rgba(255,255,255,0.35)] focus:border-[rgba(54,255,159,0.5)]"
      />
      <p className="self-end px-[calc(var(--u)*6)] pt-[calc(var(--u)*8)] text-[calc(var(--u)*12)] leading-none tabular-nums" style={{ color: BANK.text50 }}>
        {text.length}/{NOTE_MAX}
      </p>
      <GreenButton label={lang("UI_DONE")} icon={BANK_ICONS.check} onPress={done} className="mt-[calc(var(--u)*16)] w-full" />
    </div>
  );
}

/** Free text shown on the invoice. */
export default function NoteSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const lang = useLang();
  return (
    <Sheet open={open} onClose={onClose} title={lang("UI_BILLING_NOTE")} theme="billing" zClass="z-40" draggable={false}>
      <NoteBody onClose={onClose} />
    </Sheet>
  );
}
