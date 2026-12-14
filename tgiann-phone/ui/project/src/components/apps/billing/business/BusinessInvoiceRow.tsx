import { memo } from "react";
import { useAppDispatch } from "@/app/hooks";
import { openInvoice, rememberInvoice } from "@/store/billingSlice";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import { formatBankDate, formatBankMoney } from "@/lib/bankFormat";
import { BANK } from "@/components/apps/bank/bankIcons";
import { SenderGlyph, StatusBadge } from "@/components/apps/billing/billingUi";
import { invoiceMuted } from "@/components/apps/billing/billingUtils";
import type { BillingInvoice } from "@/types/billing";

export const BUSINESS_INVOICE_ROW_H = 70;

/** Business invoice: who got it, which employee sent it and when, amount over its status. Opens the invoice detail. */
function BusinessInvoiceRow({ invoice, divider }: { invoice: BillingInvoice; divider: boolean }) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const muted = invoiceMuted(invoice);
  const refunded = invoice.status === "paid" && invoice.refundedAmount > 0;
  const open = () => {
    dispatch(rememberInvoice(invoice));
    dispatch(openInvoice(invoice.id));
  };
  return (
    <button
      type="button"
      onClick={open}
      className="group relative flex w-full cursor-pointer items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*12)] px-[calc(var(--u)*6)] text-left transition-[background-color,transform,translate,scale,rotate] duration-150 hover:bg-[rgba(255,255,255,0.04)] active:scale-[0.985]"
      style={{ height: `calc(var(--u) * ${BUSINESS_INVOICE_ROW_H})` }}
    >
      <SenderGlyph type="player" invoice={invoice} />
      <span className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*5)]">
        <span className="truncate text-[calc(var(--u)*15)] leading-[1.3] font-semibold text-white">{invoice.receiverName}</span>
        <span className="truncate text-[calc(var(--u)*12)] leading-[1.3]" style={{ color: BANK.text50 }}>
          {lang("UI_BILLING_BIZ_INV_BY", invoice.issuerName, formatBankDate(invoice.createdAt))}
        </span>
        <span className="truncate text-[calc(var(--u)*11)] leading-[1.3] tabular-nums" style={{ color: "rgba(255,255,255,0.35)" }}>
          {invoice.ref}
          {refunded && ` · ${lang("UI_BILLING_REFUNDED_SHORT", formatBankMoney(invoice.refundedAmount))}`}
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-[calc(var(--u)*5)]">
        <span className={cn("text-[calc(var(--u)*15)] leading-none font-semibold tabular-nums", muted ? "line-through" : "text-white")} style={muted ? { color: BANK.text50 } : undefined}>
          {formatBankMoney(invoice.total)}
        </span>
        <StatusBadge invoice={invoice} />
      </span>
      {divider && <span className="pointer-events-none absolute right-[calc(var(--u)*6)] bottom-0 left-[calc(var(--u)*56)] h-px" style={{ background: BANK.line }} />}
    </button>
  );
}

export default memo(BusinessInvoiceRow);
