import { useLang } from "@/hooks/useLang";
import { amountDue } from "@/lib/dueTime";
import { formatBankMoney } from "@/lib/bankFormat";
import { BANK } from "@/components/apps/bank/bankIcons";
import { invoiceSubtotal, percentNumber } from "@/components/apps/billing/billingUtils";
import { BigRow, Meta } from "@/components/apps/billing/paper/parts";
import type { BillingInvoice } from "@/types/billing";

/** Subtotal and VAT, the total, then penalty / paid so far / refunded / amount due when they apply. */
export default function PaperTotals({ invoice }: { invoice: BillingInvoice }) {
  const lang = useLang();
  const penalty = invoice.penalty ?? 0;
  const paid = invoice.paidAmount ?? 0;
  const refunded = invoice.refundedAmount ?? 0;
  const due = amountDue(invoice);
  const extra = penalty > 0 || paid > 0 || refunded > 0 || due !== invoice.total;
  return (
    <>
      {(invoice.vat ?? 0) > 0 && (
        <>
          <Meta label={lang("UI_BILLING_SUBTOTAL")} value={formatBankMoney(invoiceSubtotal(invoice))} />
          <Meta label={lang("UI_BILLING_VAT", lang("UI_BILLING_PERCENT", percentNumber(invoice.vatRate ?? 0)))} value={formatBankMoney(invoice.vat ?? 0)} />
          <div className="h-[calc(var(--u)*8)]" />
        </>
      )}
      <BigRow label={lang("UI_BILLING_TOTAL")} value={formatBankMoney(invoice.total)} />
      {extra && <div className="h-[calc(var(--u)*6)]" />}
      {penalty > 0 && <Meta label={lang("UI_BILLING_PENALTY")} value={`+${formatBankMoney(penalty)}`} color={BANK.red} />}
      {paid > 0 && <Meta label={lang("UI_BILLING_PAID_SO_FAR")} value={`-${formatBankMoney(paid)}`} color={BANK.green} />}
      {refunded > 0 && <Meta label={lang("UI_BILLING_REFUNDED")} value={`+${formatBankMoney(refunded)}`} color={BANK.green} />}
      {due !== invoice.total && (
        <div className="pt-[calc(var(--u)*6)]">
          <BigRow label={lang("UI_BILLING_AMOUNT_DUE")} value={formatBankMoney(due)} />
        </div>
      )}
    </>
  );
}
