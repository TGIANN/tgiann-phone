import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Copy } from "lucide-react";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { copyText } from "@/lib/clipboard";
import { formatBankDate, formatBankMoney } from "@/lib/bankFormat";
import { BANK } from "@/components/apps/bank/bankIcons";
import { BrandMark, SenderGlyph, StatusBadge } from "@/components/apps/billing/billingUi";
import { dueText, nextDueAt } from "@/lib/dueTime";
import InstallmentList from "@/components/apps/billing/InstallmentList";
import PaperDispute from "@/components/apps/billing/paper/PaperDispute";
import PaperExtras from "@/components/apps/billing/paper/PaperExtras";
import PaperTotals from "@/components/apps/billing/paper/PaperTotals";
import { Caption, Dashed, Meta } from "@/components/apps/billing/paper/parts";
import type { BillingInvoice } from "@/types/billing";

/** Receipt card: who billed whom (with the business brand), when, the line items, totals, installments and attachments. */
export default function InvoicePaper({ invoice }: { invoice: BillingInvoice }) {
  const anim = useAnim();
  const lang = useLang();
  const dueAt = invoice.status === "unpaid" ? nextDueAt(invoice) : null;
  const due = dueAt === null ? null : dueText(dueAt);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 1500);
    return () => window.clearTimeout(id);
  }, [copied]);

  return (
    <div className="relative flex flex-col overflow-hidden rounded-[calc(var(--u)*18)] p-[calc(var(--u)*16)]" style={{ background: BANK.bar }}>
      {invoice.brandColor && <span className="pointer-events-none absolute inset-x-0 top-0 h-[calc(var(--u)*4)]" style={{ background: invoice.brandColor }} />}
      <div className="flex items-center gap-[calc(var(--u)*12)]">
        {invoice.senderType !== "player" && (invoice.brandLogo || invoice.brandColor) ? <BrandMark label={invoice.senderLabel} color={invoice.brandColor} logo={invoice.brandLogo} size={44} /> : <SenderGlyph type={invoice.senderType} invoice={invoice} size={44} />}
        <div className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*6)]">
          <p className="truncate text-[calc(var(--u)*17)] leading-[1.3] font-semibold text-white">{invoice.senderLabel}</p>
          <button
            type="button"
            onClick={() => {
              copyText(invoice.ref);
              setCopied(true);
            }}
            className="flex w-fit cursor-pointer items-center gap-[calc(var(--u)*5)] text-[calc(var(--u)*12)] leading-none tabular-nums transition-opacity duration-150 active:opacity-60"
            style={{ color: BANK.text50 }}
          >
            {invoice.ref}
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span key={copied ? "ok" : "copy"} {...anim.bankValue} className="flex">
                {copied ? <Check className="size-[calc(var(--u)*12)] text-[#36ff9f]" strokeWidth={2.6} /> : <Copy className="size-[calc(var(--u)*11)]" strokeWidth={2.2} />}
              </motion.span>
            </AnimatePresence>
          </button>
        </div>
        <span className="flex shrink-0 flex-col items-end gap-[calc(var(--u)*6)]">
          <StatusBadge invoice={invoice} />
          {due && (
            <span className="text-[calc(var(--u)*11)] leading-none tabular-nums" style={{ color: due.late ? BANK.red : BANK.text50 }}>
              {lang(due.key, due.value)}
            </span>
          )}
        </span>
      </div>

      <Dashed />
      <Meta label={lang("UI_BILLING_TO")} value={invoice.receiverName} />
      <Meta label={lang("UI_BILLING_ISSUED_BY")} value={invoice.issuerName} />
      <Meta label={lang("UI_BILLING_DATE")} value={formatBankDate(invoice.createdAt)} />
      {invoice.dueAt ? <Meta label={lang("UI_BILLING_DUE_AT")} value={formatBankDate(invoice.dueAt)} /> : null}
      {invoice.paidAt ? <Meta label={lang("UI_BILLING_PAID_AT")} value={formatBankDate(invoice.paidAt)} /> : null}
      <Dashed />

      <Caption>{lang("UI_BILLING_ITEMS")}</Caption>
      {invoice.items.map((item, i) => (
        <div key={i} className="flex items-baseline gap-[calc(var(--u)*8)] py-[calc(var(--u)*6)] text-[calc(var(--u)*14)] leading-[calc(var(--u)*18)]">
          <span className="min-w-0 flex-1 truncate text-white">{item.label}</span>
          {item.quantity > 1 && (
            <span className="shrink-0 tabular-nums" style={{ color: BANK.text50 }}>
              {item.quantity} × {formatBankMoney(item.price)}
            </span>
          )}
          <span className="shrink-0 font-medium text-white tabular-nums">{formatBankMoney(item.price * item.quantity)}</span>
        </div>
      ))}
      <Dashed />
      <PaperTotals invoice={invoice} />
      <InstallmentList invoice={invoice} />

      {invoice.note && (
        <p className="mt-[calc(var(--u)*14)] rounded-[calc(var(--u)*10)] px-[calc(var(--u)*12)] py-[calc(var(--u)*10)] text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ background: "rgba(255,255,255,0.04)", color: "rgba(255,255,255,0.75)" }}>
          {invoice.note}
        </p>
      )}
      <PaperDispute invoice={invoice} />
      <PaperExtras invoice={invoice} />
    </div>
  );
}
