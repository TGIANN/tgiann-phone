import { AnimatePresence, motion } from "motion/react";
import { Printer } from "lucide-react";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { BANK, BANK_ICONS } from "@/components/apps/bank/bankIcons";
import { GreenButton } from "@/components/apps/bank/fields";
import type { InvoiceActionsState } from "@/components/apps/billing/detail/useInvoiceActions";
import type { BillingInvoice } from "@/types/billing";

const pillClass =
  "h-[calc(var(--u)*42)] cursor-pointer rounded-full bg-[#222222] px-[calc(var(--u)*20)] text-[calc(var(--u)*16)] leading-none font-medium text-white transition-[opacity,transform,translate,scale,rotate] duration-150 hover:bg-[#2c2c2c] active:scale-96 disabled:opacity-50";
const redTextClass = "cursor-pointer self-center py-[calc(var(--u)*4)] text-[calc(var(--u)*15)] leading-none font-medium transition-opacity duration-150 active:opacity-60 disabled:opacity-50";

/** Bottom action bar: the actions that fit the invoice's state and the viewer's role. */
export default function InvoiceActions({ invoice, actions }: { invoice: BillingInvoice | undefined; actions: InvoiceActionsState }) {
  const anim = useAnim();
  const lang = useLang();
  const { can, busy } = actions;
  const any = can.answer || can.pay || can.cancel || can.refund || can.resolve;

  return (
    <AnimatePresence initial={false} mode="popLayout">
      {invoice && any && (
        <motion.div
          key={`${invoice.status}-${can.cancel}-${can.print}-${can.dispute}-${can.refund}-${can.resolve}`}
          {...anim.bankValue}
          className="flex shrink-0 flex-col gap-[calc(var(--u)*10)] px-[calc(var(--u)*12)] pt-[calc(var(--u)*10)] pb-[calc(var(--u)*34)]"
        >
          {can.answer && (
            <div className="flex gap-[calc(var(--u)*8)]">
              <button type="button" disabled={busy} onClick={() => actions.setConfirm("decline")} className={`${pillClass} flex-1`}>
                {lang("UI_BILLING_DECLINE")}
              </button>
              <GreenButton label={lang(actions.needsSignature ? "UI_BILLING_SIGNATURE_ACCEPT" : "UI_BILLING_ACCEPT")} icon={BANK_ICONS.check} disabled={busy} onPress={() => actions.accept()} className="flex-1 px-[calc(var(--u)*40)]" />
            </div>
          )}
          {can.pay &&
            (can.dispute ? (
              <div className="flex gap-[calc(var(--u)*8)]">
                <button type="button" disabled={busy} onClick={() => actions.setSheet("dispute")} className={`${pillClass} shrink-0`}>
                  {lang("UI_BILLING_DISPUTE")}
                </button>
                <GreenButton label={actions.payLabel} disabled={busy} onPress={actions.openPay} className="min-w-0 flex-1 px-[calc(var(--u)*40)]" />
              </div>
            ) : (
              <GreenButton label={actions.payLabel} disabled={busy} onPress={actions.openPay} />
            ))}
          {can.resolve && <GreenButton label={lang("UI_BILLING_RESOLVE")} icon={BANK_ICONS.check} disabled={busy} onPress={() => actions.setSheet("resolve")} />}
          {can.refund && (
            <button type="button" disabled={busy} onClick={() => actions.setSheet("refund")} className={redTextClass} style={{ color: BANK.red }}>
              {lang("UI_BILLING_REFUND")}
            </button>
          )}
          {can.print && (
            <button type="button" disabled={busy} onClick={actions.print} className={`${pillClass} flex items-center justify-center gap-[calc(var(--u)*8)]`}>
              <Printer className="size-[calc(var(--u)*18)]" />
              {lang("UI_BILLING_PRINT")}
            </button>
          )}
          {can.cancel && (
            <button type="button" disabled={busy} onClick={() => actions.setConfirm("cancel")} className={redTextClass} style={{ color: BANK.red }}>
              {lang("UI_BILLING_CANCEL")}
            </button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
