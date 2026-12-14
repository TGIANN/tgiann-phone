import { useState, type KeyboardEvent } from "react";
import { DollarSign, MessageSquareText } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { useSheetFocus } from "@/hooks/useSheetFocus";
import { formatBankMoney, parseAmount } from "@/lib/bankFormat";
import Sheet, { SHEET_TITLE_H } from "@/components/Sheet";
import { BANK, BANK_ICONS } from "@/components/apps/bank/bankIcons";
import { GreenButton, PillField } from "@/components/apps/bank/fields";
import ChipPicker from "@/components/apps/billing/ChipPicker";

const REASON_MAX = 120;
const inputClass = "min-w-0 flex-1 bg-transparent text-[calc(var(--u)*15)] text-white outline-none placeholder:text-[rgba(255,255,255,0.4)]";

interface RefundSheetProps {
  open: boolean;
  /** Paid minus already refunded. */
  refundable: number;
  busy: boolean;
  onClose: () => void;
  onSubmit: (amount: number, reason: string) => void;
}

function RefundBody({ refundable, busy, onSubmit }: Omit<RefundSheetProps, "open" | "onClose">) {
  const lang = useLang();
  const [raw, setRaw] = useState(String(refundable));
  const [reason, setReason] = useState("");
  const amountRef = useSheetFocus<HTMLInputElement>(true);
  const amount = parseAmount(raw);
  const half = Math.max(1, Math.floor(refundable / 2));
  const valid = amount >= 1 && amount <= refundable;
  const chip = amount === refundable ? "full" : amount === half ? "half" : null;

  const submit = () => valid && !busy && onSubmit(amount, reason);
  const onEnter = (e: KeyboardEvent<HTMLInputElement>) => e.key === "Enter" && submit();

  return (
    <div className="flex flex-col gap-[calc(var(--u)*10)] px-[calc(var(--u)*16)] pb-[calc(var(--u)*40)]" style={{ paddingTop: `calc(var(--u) * ${SHEET_TITLE_H})` }}>
      <PillField icon={DollarSign} invalid={raw !== "" && !valid}>
        <input
          ref={amountRef}
          inputMode="numeric"
          value={raw}
          onChange={(e) => setRaw(e.target.value.replace(/\D/g, "").slice(0, 9))}
          onKeyDown={onEnter}
          placeholder={formatBankMoney(refundable)}
          className={`${inputClass} tabular-nums`}
        />
      </PillField>
      <p className="px-[calc(var(--u)*6)] text-[calc(var(--u)*12)] leading-none tabular-nums" style={{ color: amount > refundable ? BANK.red : BANK.text50 }}>
        {lang("UI_BILLING_REFUND_HINT", formatBankMoney(refundable))}
      </p>
      {refundable > 1 && (
        <ChipPicker
          value={chip}
          onChange={(key) => setRaw(String(key === "full" ? refundable : half))}
          options={[
            { key: "full", label: lang("UI_BILLING_REFUND_FULL") },
            { key: "half", label: lang("UI_BILLING_REFUND_HALF") },
          ]}
        />
      )}
      <PillField icon={MessageSquareText}>
        <input value={reason} maxLength={REASON_MAX} onChange={(e) => setReason(e.target.value.slice(0, REASON_MAX))} onKeyDown={onEnter} placeholder={lang("UI_BILLING_REFUND_REASON")} className={inputClass} spellCheck={false} />
      </PillField>
      <GreenButton label={lang("UI_BILLING_REFUND_CONFIRM", formatBankMoney(valid ? amount : 0))} icon={BANK_ICONS.check} disabled={busy || !valid} onPress={submit} className="mt-[calc(var(--u)*6)] w-full" />
    </div>
  );
}

/** Manager sends paid money back to the receiver, all of it or a part. */
export default function RefundSheet({ open, refundable, busy, onClose, onSubmit }: RefundSheetProps) {
  const lang = useLang();
  return (
    <Sheet open={open} onClose={onClose} title={lang("UI_BILLING_REFUND_TITLE")} theme="billing" zClass="z-40" draggable={false}>
      <RefundBody refundable={refundable} busy={busy} onSubmit={onSubmit} />
    </Sheet>
  );
}
