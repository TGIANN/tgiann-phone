import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { formatBankDate, formatBankMoney } from "@/lib/bankFormat";
import { PAPER } from "@/components/paper/paperTheme";
import type { BillingInvoice } from "@/types/billing";


const RESOLUTION_KEY = { rejected: "UI_BILLING_RESOLVE_REJECTED_DONE", reduced: "UI_BILLING_RESOLVE_REDUCED_DONE", cancelled: "UI_BILLING_RESOLVE_CANCELLED_DONE" } as const;

export function Dashed() {
  return <div className="my-[1.4vh] border-t border-dashed" style={{ borderColor: PAPER.rule }} />;
}

export function Caption({ children }: { children: ReactNode }) {
  return (
    <div className="mb-[0.8vh] text-[1.2vh] leading-none font-semibold tracking-[0.12em] uppercase" style={{ color: PAPER.muted }}>
      {children}
    </div>
  );
}

export function Line({ label, value, sub, strong, color }: { label: ReactNode; value: ReactNode; sub?: ReactNode; strong?: boolean; color?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-[1.6vh] py-[0.35vh]" style={{ color: color ?? PAPER.ink }}>
      <span className={strong ? "text-[1.6vh] font-bold" : "text-[1.3vh]"} style={strong || color ? undefined : { color: PAPER.muted }}>
        {label}
      </span>
      <span className={`min-w-0 text-right tabular-nums ${strong ? "text-[2.2vh] font-extrabold" : "text-[1.35vh] font-semibold"}`}>
        {value}
        {sub && <span className="block text-[1.15vh] font-medium" style={{ color: PAPER.muted }}>{sub}</span>}
      </span>
    </div>
  );
}

export function ItemLines({ invoice }: { invoice: BillingInvoice }) {
  const lang = useLang();
  return (
    <div>
      <Caption>{lang("UI_BILLING_ITEMS")}</Caption>
      {invoice.items.map((item, i) => (
        <div key={i} className="flex items-baseline justify-between gap-[1.6vh] py-[0.4vh]">
          <div className="min-w-0">
            <div className="text-[1.4vh] leading-[1.8vh] font-semibold break-words">{item.label}</div>
            <div className="text-[1.2vh] tabular-nums" style={{ color: PAPER.muted }}>
              {item.quantity} × {formatBankMoney(item.price)}
            </div>
          </div>
          <span className="shrink-0 text-[1.4vh] font-semibold tabular-nums">{formatBankMoney(item.price * item.quantity)}</span>
        </div>
      ))}
    </div>
  );
}

export function Totals({ invoice }: { invoice: BillingInvoice }) {
  const lang = useLang();
  const penalty = invoice.penalty ?? 0;
  const paid = invoice.paidAmount ?? 0;
  const due = invoice.amountDue ?? 0;
  const open = invoice.status === "unpaid" || invoice.status === "pending" || invoice.status === "disputed";
  return (
    <div>
      {invoice.subtotal !== undefined && invoice.subtotal !== invoice.total && <Line label={lang("UI_BILLING_SUBTOTAL")} value={formatBankMoney(invoice.subtotal)} />}
      {!!invoice.vat && <Line label={lang("UI_BILLING_VAT", lang("UI_BILLING_PERCENT", invoice.vatRate ?? 0))} value={formatBankMoney(invoice.vat)} />}
      {penalty > 0 && <Line label={lang("UI_BILLING_PENALTY")} value={formatBankMoney(penalty)} color={PAPER.red} />}
      {paid > 0 && <Line label={lang("UI_BILLING_PAID_SO_FAR")} value={formatBankMoney(paid)} />}
      {invoice.refundedAmount > 0 && <Line label={lang("UI_BILLING_REFUNDED")} value={`-${formatBankMoney(invoice.refundedAmount)}`} />}
      <div className="mt-[0.6vh] border-t-[0.2vh] pt-[0.6vh]" style={{ borderColor: PAPER.ink }}>
        <Line label={lang("UI_BILLING_TOTAL")} value={formatBankMoney(invoice.total + penalty)} strong />
      </div>
      {open && due > 0 && due !== invoice.total && <Line label={lang("UI_BILLING_AMOUNT_DUE")} value={formatBankMoney(due)} color={PAPER.red} />}
    </div>
  );
}

export function Installments({ invoice }: { invoice: BillingInvoice }) {
  const lang = useLang();
  const parts = invoice.installments ?? [];
  if (parts.length < 2) return null;
  return (
    <>
      <Dashed />
      <Caption>{lang("UI_BILLING_INSTALLMENTS")}</Caption>
      {parts.map((part) => (
        <div key={part.seq} className="flex items-center gap-[1vh] py-[0.4vh] text-[1.3vh]">
          <span className="flex size-[1.8vh] shrink-0 items-center justify-center rounded-[0.4vh] border-[0.15vh]" style={{ borderColor: PAPER.ink, background: part.paidAt ? PAPER.ink : "transparent" }}>
            {part.paidAt && <Check className="size-[1.2vh]" strokeWidth={3} color={PAPER.bg} />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="font-semibold">{lang("UI_BILLING_INSTALLMENT_N", part.seq, parts.length)}</span>
            <span className="block text-[1.15vh] tabular-nums" style={{ color: PAPER.muted }}>
              {part.paidAt ? `${lang("UI_BILLING_PAID_AT")} ${formatBankDate(part.paidAt)}` : `${lang("UI_BILLING_DUE_AT")} ${formatBankDate(part.dueAt)}`}
            </span>
          </span>
          <span className="shrink-0 font-semibold tabular-nums">{formatBankMoney(part.amount + part.penalty)}</span>
        </div>
      ))}
    </>
  );
}

export function Refunds({ invoice }: { invoice: BillingInvoice }) {
  const lang = useLang();
  if (!invoice.refunds?.length) return null;
  return (
    <>
      <Dashed />
      <Caption>{lang("UI_BILLING_REFUNDS")}</Caption>
      {invoice.refunds.map((refund) => (
        <Line key={refund.id} label={refund.reason || refund.actorName} value={`-${formatBankMoney(refund.amount)}`} sub={formatBankDate(refund.createdAt)} />
      ))}
    </>
  );
}

export function Dispute({ invoice }: { invoice: BillingInvoice }) {
  const lang = useLang();
  const dispute = invoice.dispute;
  if (!dispute) return null;
  return (
    <>
      <Dashed />
      <Caption>{lang("UI_BILLING_DISPUTE")}</Caption>
      <p className="text-[1.3vh] leading-[1.8vh] break-words">{dispute.reason}</p>
      <Line label={lang("UI_BILLING_DISPUTE_OPENED")} value={formatBankDate(dispute.openedAt)} />
      {dispute.resolution && (
        <Line label={lang("UI_BILLING_RESOLUTION")} value={lang(RESOLUTION_KEY[dispute.resolution])} sub={[dispute.resolverName, formatBankDate(dispute.resolvedAt)].filter(Boolean).join(" · ")} />
      )}
      {dispute.note && <p className="mt-[0.4vh] text-[1.25vh] leading-[1.7vh] break-words" style={{ color: PAPER.muted }}>{dispute.note}</p>}
    </>
  );
}
