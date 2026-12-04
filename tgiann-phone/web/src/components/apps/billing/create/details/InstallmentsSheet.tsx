import { useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setDraftTerms } from "@/store/billingSlice";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { formatBankMoney } from "@/lib/bankFormat";
import Sheet, { SHEET_TITLE_H } from "@/components/Sheet";
import { BANK, BANK_ICONS } from "@/components/apps/bank/bankIcons";
import { GreenButton } from "@/components/apps/bank/fields";
import { INSTALLMENT_MAX_DAYS, installmentsInvalid } from "@/components/apps/billing/billingUtils";
import { useDraftSender } from "@/components/apps/billing/useBilling";
import { draftMoney } from "@/components/apps/billing/create/wizard";
import Stepper from "@/components/apps/billing/create/Stepper";

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

function StepperRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-[calc(var(--u)*12)] py-[calc(var(--u)*10)]">
      <p className="min-w-0 flex-1 truncate text-[calc(var(--u)*15)] leading-[1.3] font-medium text-white first-letter:uppercase">{label}</p>
      {children}
    </div>
  );
}

/** Mounted with the sheet so every open starts from the draft's split. */
function InstallmentsBody({ onClose }: { onClose: () => void }) {
  const dispatch = useAppDispatch();
  const anim = useAnim();
  const lang = useLang();
  const sender = useDraftSender();
  const limits = useAppSelector((s) => s.billing.limits);
  const draft = useAppSelector((s) => s.billing.draft);
  const maxCount = Math.max(1, limits.installmentsMax ?? 1);
  const minDays = limits.installmentMinDays ?? 1;
  const [count, setCount] = useState(clamp(draft.terms.installmentCount, 1, maxCount));
  const [days, setDays] = useState(clamp(draft.terms.installmentDays, minDays, INSTALLMENT_MAX_DAYS));
  const invalid = installmentsInvalid({ ...draft.terms, installmentCount: count, installmentDays: days }, limits);
  const { total } = draftMoney(draft, sender, limits);

  const done = () => {
    if (invalid) return;
    dispatch(setDraftTerms({ installmentCount: count, installmentDays: days }));
    onClose();
  };

  return (
    <div className="flex flex-col px-[calc(var(--u)*16)] pb-[calc(var(--u)*40)]" style={{ paddingTop: `calc(var(--u) * ${SHEET_TITLE_H})` }}>
      <StepperRow label={count > 1 ? lang("UI_BILLING_INSTALLMENTS_COUNT", count) : lang("UI_BILLING_INSTALLMENTS_OFF")}>
        <Stepper value={count} min={1} max={maxCount} onChange={setCount} />
      </StepperRow>
      <AnimatePresence initial={false}>
        {count > 1 && (
          <motion.div key="split" {...anim.bankExpand} className="overflow-hidden">
            <StepperRow label={lang("UI_BILLING_INSTALLMENTS_EVERY", days)}>
              <Stepper value={days} min={minDays} max={INSTALLMENT_MAX_DAYS} onChange={setDays} />
            </StepperRow>
            <p
              className="rounded-[calc(var(--u)*12)] px-[calc(var(--u)*12)] py-[calc(var(--u)*10)] text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)] tabular-nums"
              style={{
                background: "rgba(255,255,255,0.04)",
                color: BANK.text50,
              }}
            >
              {lang("UI_BILLING_SPLIT_PREVIEW", count, formatBankMoney(Math.floor(total / count)), days)}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
      <GreenButton label={lang("UI_DONE")} icon={BANK_ICONS.check} disabled={invalid} onPress={done} className="mt-[calc(var(--u)*20)] w-full" />
    </div>
  );
}

/** Split the invoice into equal parts collected on a fixed gap. */
export default function InstallmentsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const lang = useLang();
  return (
    <Sheet open={open} onClose={onClose} title={lang("UI_BILLING_INSTALLMENTS")} theme="billing" zClass="z-40" draggable={false}>
      <InstallmentsBody onClose={onClose} />
    </Sheet>
  );
}
