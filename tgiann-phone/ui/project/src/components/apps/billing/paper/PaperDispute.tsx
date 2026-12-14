import { useLang } from "@/hooks/useLang";
import { formatBankDate, formatBankMoney } from "@/lib/bankFormat";
import { BANK } from "@/components/apps/bank/bankIcons";
import { Caption, Meta } from "@/components/apps/billing/paper/parts";
import type { BillingResolution } from "@/components/apps/billing/billingApi";
import type { BillingInvoice } from "@/types/billing";

const RESOLUTION_LANG: Record<BillingResolution, string> = {
  rejected: "UI_BILLING_RESOLVE_REJECTED_DONE",
  reduced: "UI_BILLING_RESOLVE_REDUCED_DONE",
  cancelled: "UI_BILLING_RESOLVE_CANCELLED_DONE",
};

const boxStyle = { background: "rgba(255,255,255,0.04)", color: "rgba(255,255,255,0.75)" };

/** The receiver's dispute with its outcome, then the refunds sent back. */
export default function PaperDispute({ invoice }: { invoice: BillingInvoice }) {
  const lang = useLang();
  const dispute = invoice.dispute;
  const refunds = invoice.refunds ?? [];
  return (
    <>
      {dispute && (
        <div className="mt-[calc(var(--u)*14)] flex flex-col">
          <Caption>{lang("UI_BILLING_DISPUTE")}</Caption>
          <p className="rounded-[calc(var(--u)*10)] px-[calc(var(--u)*12)] py-[calc(var(--u)*10)] text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)] break-words" style={boxStyle}>
            {dispute.reason}
          </p>
          <Meta label={lang("UI_BILLING_DISPUTE_OPENED")} value={formatBankDate(dispute.openedAt)} />
          {dispute.resolution && (
            <>
              <Meta label={lang("UI_BILLING_RESOLUTION")} value={lang(RESOLUTION_LANG[dispute.resolution])} />
              {(dispute.resolverName || dispute.resolvedAt) && (
                <p className="pb-[calc(var(--u)*4)] text-[calc(var(--u)*12)] leading-none" style={{ color: BANK.text50 }}>
                  {[dispute.resolverName, formatBankDate(dispute.resolvedAt)].filter(Boolean).join(" · ")}
                </p>
              )}
              {dispute.note && (
                <p className="mt-[calc(var(--u)*6)] rounded-[calc(var(--u)*10)] px-[calc(var(--u)*12)] py-[calc(var(--u)*10)] text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)] break-words" style={boxStyle}>
                  {dispute.note}
                </p>
              )}
            </>
          )}
        </div>
      )}
      {refunds.length > 0 && (
        <div className="mt-[calc(var(--u)*14)] flex flex-col">
          <Caption>{lang("UI_BILLING_REFUNDS")}</Caption>
          {refunds.map((refund) => (
            <div key={refund.id} className="flex items-center gap-[calc(var(--u)*10)] py-[calc(var(--u)*6)]">
              <span className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*4)]">
                <span className="truncate text-[calc(var(--u)*14)] leading-[calc(var(--u)*18)] text-white">{refund.actorName}</span>
                <span className="truncate text-[calc(var(--u)*12)] leading-none" style={{ color: BANK.text50 }}>
                  {[formatBankDate(refund.createdAt), refund.reason].filter(Boolean).join(" · ")}
                </span>
              </span>
              <span className="shrink-0 text-[calc(var(--u)*14)] font-medium tabular-nums" style={{ color: BANK.green }}>
                +{formatBankMoney(refund.amount)}
              </span>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
