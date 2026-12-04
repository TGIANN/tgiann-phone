import { Check } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { dueText, nextInstallment } from "@/lib/dueTime";
import { formatBankDate, formatBankMoney } from "@/lib/bankFormat";
import { BANK } from "@/components/apps/bank/bankIcons";
import { Caption, Dashed } from "@/components/apps/billing/paper/parts";
import type { BillingInstallment, BillingInvoice } from "@/types/billing";

const ROW_H = 50;

function InstallmentRow({ part, count, next, active }: { part: BillingInstallment; count: number; next: boolean; active: boolean }) {
  const lang = useLang();
  const paid = !!part.paidAt;
  const due = !paid && active ? dueText(part.dueAt) : null;
  return (
    <div className="flex items-center gap-[calc(var(--u)*10)]" style={{ height: `calc(var(--u) * ${ROW_H})`, opacity: paid ? 0.6 : 1 }}>
      <span
        className="flex size-[calc(var(--u)*26)] shrink-0 items-center justify-center rounded-full text-[calc(var(--u)*12)] leading-none font-semibold tabular-nums"
        style={paid ? { background: "rgba(54,255,159,0.14)", color: BANK.green } : { background: "rgba(255,255,255,0.06)", color: "#ffffff" }}
      >
        {paid ? <Check className="size-[calc(var(--u)*14)]" strokeWidth={2.8} /> : part.seq}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*5)]">
        <span className="flex items-center gap-[calc(var(--u)*6)]">
          <span className="truncate text-[calc(var(--u)*14)] leading-[1.3] font-medium text-white">{lang("UI_BILLING_INSTALLMENT_N", part.seq, count)}</span>
          {next && (
            <span className="shrink-0 rounded-full px-[calc(var(--u)*6)] py-[calc(var(--u)*3)] text-[calc(var(--u)*10)] leading-none font-semibold" style={{ background: "rgba(54,255,159,0.14)", color: BANK.green }}>
              {lang("UI_BILLING_INSTALLMENT_NEXT")}
            </span>
          )}
        </span>
        <span className="truncate text-[calc(var(--u)*12)] leading-[1.3]" style={{ color: due?.late ? BANK.red : BANK.text50 }}>
          {paid ? `${lang("UI_BILLING_INSTALLMENT_PAID")} · ${formatBankDate(part.paidAt)}` : due ? lang(due.key, due.value) : formatBankDate(part.dueAt)}
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-[calc(var(--u)*5)]">
        <span className="text-[calc(var(--u)*14)] leading-none font-semibold text-white tabular-nums">{formatBankMoney(part.amount)}</span>
        {part.penalty > 0 && (
          <span className="text-[calc(var(--u)*11)] leading-none font-medium tabular-nums" style={{ color: BANK.red }}>
            +{formatBankMoney(part.penalty)}
          </span>
        )}
      </span>
    </div>
  );
}

/** The parts of a split invoice: paid ones checked, the next open one tagged. */
export default function InstallmentList({ invoice }: { invoice: BillingInvoice }) {
  const lang = useLang();
  const parts = invoice.installments ?? [];
  if (parts.length === 0) return null;
  const next = nextInstallment(invoice);
  const active = invoice.status === "unpaid";
  return (
    <>
      <Dashed />
      <Caption>{lang("UI_BILLING_INSTALLMENTS")}</Caption>
      {parts.map((part) => (
        <InstallmentRow key={part.seq} part={part} count={parts.length} next={active && next?.seq === part.seq} active={active} />
      ))}
    </>
  );
}
