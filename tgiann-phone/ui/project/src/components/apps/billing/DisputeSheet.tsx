import { useState } from "react";
import { useLang } from "@/hooks/useLang";
import { useSheetFocus } from "@/hooks/useSheetFocus";
import Sheet, { SHEET_TITLE_H } from "@/components/Sheet";
import { BANK, BANK_ICONS } from "@/components/apps/bank/bankIcons";
import { GreenButton } from "@/components/apps/bank/fields";

const REASON_MIN = 3;
const REASON_MAX = 200;

interface DisputeSheetProps {
  open: boolean;
  busy: boolean;
  onClose: () => void;
  onSubmit: (reason: string) => void;
}

function DisputeBody({ busy, onSubmit }: Omit<DisputeSheetProps, "open" | "onClose">) {
  const lang = useLang();
  const [reason, setReason] = useState("");
  const inputRef = useSheetFocus<HTMLTextAreaElement>(true);
  const valid = reason.trim().length >= REASON_MIN;

  return (
    <div className="flex flex-col px-[calc(var(--u)*16)] pb-[calc(var(--u)*40)]" style={{ paddingTop: `calc(var(--u) * ${SHEET_TITLE_H})` }}>
      <p className="pb-[calc(var(--u)*12)] text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ color: BANK.text50 }}>
        {lang("UI_BILLING_DISPUTE_HINT")}
      </p>
      <textarea
        ref={inputRef}
        rows={4}
        maxLength={REASON_MAX}
        value={reason}
        onChange={(e) => setReason(e.target.value.slice(0, REASON_MAX))}
        placeholder={lang("UI_BILLING_DISPUTE_REASON")}
        className="ph-scroll w-full resize-none rounded-[calc(var(--u)*14)] border border-[rgba(255,255,255,0.1)] bg-[#171717] px-[calc(var(--u)*14)] py-[calc(var(--u)*12)] text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] text-white outline-none transition-colors duration-150 placeholder:text-[rgba(255,255,255,0.35)] focus:border-[rgba(54,255,159,0.5)]"
      />
      <p className="self-end px-[calc(var(--u)*6)] pt-[calc(var(--u)*8)] text-[calc(var(--u)*12)] leading-none tabular-nums" style={{ color: BANK.text50 }}>
        {reason.length}/{REASON_MAX}
      </p>
      <GreenButton label={lang("UI_BILLING_DISPUTE_SEND")} icon={BANK_ICONS.check} disabled={busy || !valid} onPress={() => onSubmit(reason)} className="mt-[calc(var(--u)*16)] w-full" />
    </div>
  );
}

/** Receiver's objection to an unpaid invoice: a short reason, payment pauses until it is settled. */
export default function DisputeSheet({ open, busy, onClose, onSubmit }: DisputeSheetProps) {
  const lang = useLang();
  return (
    <Sheet open={open} onClose={onClose} title={lang("UI_BILLING_DISPUTE_TITLE")} theme="billing" zClass="z-40" draggable={false}>
      <DisputeBody busy={busy} onSubmit={onSubmit} />
    </Sheet>
  );
}
