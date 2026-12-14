import { useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { DollarSign, MessageSquareText } from "lucide-react";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { useSheetFocus } from "@/hooks/useSheetFocus";
import { formatBankMoney, parseAmount } from "@/lib/bankFormat";
import Sheet, { SHEET_TITLE_H } from "@/components/Sheet";
import { BANK, BANK_ICONS } from "@/components/apps/bank/bankIcons";
import { GreenButton, PillField } from "@/components/apps/bank/fields";
import Segmented from "@/components/apps/billing/Segmented";
import type { BillingResolution } from "@/components/apps/billing/billingApi";

const NOTE_MAX = 200;
const inputClass = "min-w-0 flex-1 bg-transparent text-[calc(var(--u)*15)] text-white outline-none placeholder:text-[rgba(255,255,255,0.4)]";

const OUTCOMES: { value: BillingResolution; label: string; desc: string }[] = [
  { value: "rejected", label: "UI_BILLING_RESOLVE_REJECT", desc: "UI_BILLING_RESOLVE_REJECT_DESC" },
  { value: "reduced", label: "UI_BILLING_RESOLVE_REDUCE", desc: "UI_BILLING_RESOLVE_REDUCE_DESC" },
  { value: "cancelled", label: "UI_BILLING_RESOLVE_CANCEL", desc: "UI_BILLING_RESOLVE_CANCEL_DESC" },
];

interface ResolveSheetProps {
  open: boolean;
  total: number;
  /** Collected so far: the lowest allowed new total. */
  paid: number;
  /** What a cancel would send back. */
  refundable: number;
  busy: boolean;
  onClose: () => void;
  onSubmit: (resolution: BillingResolution, note: string, newTotal?: number) => void;
}

function ResolveBody({ total, paid, refundable, busy, onSubmit }: Omit<ResolveSheetProps, "open" | "onClose">) {
  const anim = useAnim();
  const lang = useLang();
  const [outcome, setOutcome] = useState<BillingResolution>("rejected");
  const [raw, setRaw] = useState("");
  const [note, setNote] = useState("");
  const reduce = outcome === "reduced";
  const amountRef = useSheetFocus<HTMLInputElement>(reduce, 120);
  const newTotal = parseAmount(raw);
  const totalValid = raw !== "" && newTotal >= paid && newTotal < total;
  const valid = !reduce || totalValid;
  const desc = OUTCOMES.find((x) => x.value === outcome)?.desc ?? OUTCOMES[0].desc;

  const submit = () => valid && !busy && onSubmit(outcome, note, reduce ? newTotal : undefined);
  const onEnter = (e: KeyboardEvent<HTMLInputElement>) => e.key === "Enter" && submit();

  return (
    <div className="flex flex-col gap-[calc(var(--u)*10)] px-[calc(var(--u)*16)] pb-[calc(var(--u)*40)]" style={{ paddingTop: `calc(var(--u) * ${SHEET_TITLE_H})` }}>
      <Segmented value={outcome} onChange={setOutcome} options={OUTCOMES.map((x) => ({ value: x.value, label: lang(x.label) }))} />
      <div className="flex min-h-[calc(var(--u)*18)] items-center justify-center">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.p key={outcome} {...anim.bankValue} className="text-center text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ color: BANK.text50 }}>
            {lang(desc)}
          </motion.p>
        </AnimatePresence>
      </div>
      {reduce && (
        <>
          <PillField icon={DollarSign} invalid={raw !== "" && !totalValid}>
            <input
              ref={amountRef}
              inputMode="numeric"
              value={raw}
              onChange={(e) => setRaw(e.target.value.replace(/\D/g, "").slice(0, 9))}
              onKeyDown={onEnter}
              placeholder={lang("UI_BILLING_NEW_TOTAL")}
              className={`${inputClass} tabular-nums`}
            />
          </PillField>
          <p className="px-[calc(var(--u)*6)] text-[calc(var(--u)*12)] leading-none tabular-nums" style={{ color: raw !== "" && !totalValid ? BANK.red : BANK.text50 }}>
            {lang("UI_BILLING_RESOLVE_REDUCE_HINT", formatBankMoney(paid), formatBankMoney(Math.max(paid, total - 1)))}
          </p>
        </>
      )}
      {outcome === "cancelled" && refundable > 0 && (
        <p className="px-[calc(var(--u)*6)] text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)] font-medium" style={{ color: BANK.red }}>
          {lang("UI_BILLING_RESOLVE_CANCEL_WARN", formatBankMoney(refundable))}
        </p>
      )}
      <PillField icon={MessageSquareText}>
        <input value={note} maxLength={NOTE_MAX} onChange={(e) => setNote(e.target.value.slice(0, NOTE_MAX))} onKeyDown={onEnter} placeholder={lang("UI_BILLING_RESOLVE_NOTE")} className={inputClass} spellCheck={false} />
      </PillField>
      <GreenButton label={lang("UI_BILLING_RESOLVE_CONFIRM")} icon={BANK_ICONS.check} disabled={busy || !valid} onPress={submit} className="mt-[calc(var(--u)*6)] w-full" />
    </div>
  );
}

/** Settles a dispute: keep the invoice, lower its total, or cancel it (paid money goes back). */
export default function ResolveSheet({ open, onClose, ...props }: ResolveSheetProps) {
  const lang = useLang();
  return (
    <Sheet open={open} onClose={onClose} title={lang("UI_BILLING_RESOLVE")} theme="billing" zClass="z-40" draggable={false}>
      <ResolveBody {...props} />
    </Sheet>
  );
}
