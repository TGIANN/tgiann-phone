import { memo } from "react";
import { useAppDispatch } from "@/app/hooks";
import { openInvoice, rememberInvoice } from "@/store/billingSlice";
import { formatBankDate, formatBankMoney } from "@/lib/bankFormat";
import { cn } from "@/lib/utils";
import { dueText, nextDueAt } from "@/lib/dueTime";
import { useLang } from "@/hooks/useLang";
import { BANK } from "@/components/apps/bank/bankIcons";
import { SenderGlyph, StatusBadge } from "@/components/apps/billing/billingUi";
import { invoiceMuted } from "@/components/apps/billing/billingUtils";
import type { BillingInvoice } from "@/types/billing";

export const INVOICE_ROW_H = 68;

/** One invoice: sender glyph, counterpart + first item and date, amount over its status. `remember` keeps invoices outside the player's boxes openable. */
function InvoiceRow({ invoice, outgoing, divider = true, remember = false }: { invoice: BillingInvoice; outgoing: boolean; divider?: boolean; remember?: boolean }) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const who = outgoing ? invoice.receiverName : invoice.senderLabel;
  const first = invoice.items[0]?.label ?? invoice.ref;
  const more = invoice.items.length > 1 ? ` +${invoice.items.length - 1}` : "";
  const muted = invoiceMuted(invoice);
  const refunded = invoice.status === "paid" && invoice.refundedAmount > 0;
  const dueAt = invoice.status === "unpaid" ? nextDueAt(invoice) : null;
  const due = dueAt === null ? null : dueText(dueAt);
  return (
    <button
      type="button"
      onClick={() => {
        if (remember) dispatch(rememberInvoice(invoice));
        dispatch(openInvoice(invoice.id));
      }}
      className="relative flex w-full cursor-pointer items-center gap-[calc(var(--u)*12)] text-left transition-[opacity,transform,translate,scale,rotate] duration-150 active:scale-[0.985] active:opacity-80"
      style={{ height: `calc(var(--u) * ${INVOICE_ROW_H})` }}
    >
      <SenderGlyph type={outgoing ? "player" : invoice.senderType} invoice={invoice} />
      <span className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*5)]">
        <span className="truncate text-[calc(var(--u)*15)] leading-[1.3] font-semibold text-white">{who}</span>
        <span className="truncate text-[calc(var(--u)*12)] leading-[1.3]" style={{ color: BANK.text50 }}>
          {first}
          {more} · {due ? <span style={due.late ? { color: BANK.red } : undefined}>{lang(due.key, due.value)}</span> : refunded ? lang("UI_BILLING_REFUNDED_SHORT", formatBankMoney(invoice.refundedAmount)) : formatBankDate(invoice.createdAt)}
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-[calc(var(--u)*5)]">
        <span className={cn("text-[calc(var(--u)*15)] leading-none font-semibold tabular-nums", muted ? "line-through" : "text-white")} style={muted ? { color: BANK.text50 } : undefined}>
          {formatBankMoney(invoice.total)}
        </span>
        <StatusBadge invoice={invoice} />
      </span>
      {divider && <span className="pointer-events-none absolute right-0 bottom-0 left-[calc(var(--u)*50)] h-px" style={{ background: BANK.line }} />}
    </button>
  );
}

export default memo(InvoiceRow);
