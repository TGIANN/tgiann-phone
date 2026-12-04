import type { CSSProperties } from "react";
import { useLang } from "@/hooks/useLang";
import { formatBankDate } from "@/lib/bankFormat";
import { dueText, nextDueAt } from "@/lib/dueTime";
import RemoteImage from "@/components/RemoteImage";
import SignatureSvg from "@/components/apps/billing/SignatureSvg";
import { invoiceState } from "@/components/apps/billing/billingUtils";
import { Caption, Dashed, Dispute, Installments, ItemLines, Line, Refunds, Totals } from "@/components/paper/PaperRows";
import { PAPER } from "@/components/paper/paperTheme";
import type { BillingInvoice, BillingStatus } from "@/types/billing";

const TEXTURE: CSSProperties = {
  backgroundColor: PAPER.bg,
  backgroundImage: "repeating-linear-gradient(0deg, rgba(27,27,27,0.018) 0, rgba(27,27,27,0.018) 0.1vh, transparent 0.1vh, transparent 0.4vh), linear-gradient(180deg, rgba(255,255,255,0.4) 0%, rgba(120,100,70,0.05) 100%)",
  color: PAPER.ink,
};

const PERFORATION: CSSProperties = {
  backgroundImage: `radial-gradient(circle at 0.6vh 0, transparent 0.32vh, ${PAPER.bg} 0.36vh)`,
  backgroundSize: "1.2vh 0.8vh",
};

const ZIGZAG: CSSProperties = {
  backgroundImage: `linear-gradient(135deg, ${PAPER.bg} 50%, transparent 50%), linear-gradient(225deg, ${PAPER.bg} 50%, transparent 50%)`,
  backgroundSize: "1.2vh 1.2vh",
};

const SCROLL = "overflow-y-auto [&::-webkit-scrollbar]:w-[0.5vh] [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[rgba(27,27,27,0.18)] [&::-webkit-scrollbar-track]:bg-transparent";

const STAMP: Partial<Record<BillingStatus, { key: string; color: string }>> = {
  paid: { key: "UI_BILLING_STATUS_PAID", color: PAPER.green },
  cancelled: { key: "UI_BILLING_STATUS_CANCELLED", color: PAPER.red },
  refunded: { key: "UI_BILLING_STATUS_REFUNDED", color: PAPER.red },
  disputed: { key: "UI_BILLING_STATUS_DISPUTED", color: PAPER.red },
};

/** The printed invoice: cream paper with a perforated top and a torn zig-zag bottom. */
export default function PaperSheet({ invoice }: { invoice: BillingInvoice }) {
  const lang = useLang();
  const state = invoiceState(invoice);
  const due = invoice.status === "unpaid" || invoice.status === "pending" ? nextDueAt(invoice) : null;
  const dueInfo = due ? dueText(due) : null;
  const stamp = STAMP[invoice.status];
  const brand = invoice.brandColor || PAPER.ink;

  return (
    <div className="flex w-[38vh] flex-col [filter:drop-shadow(0_1.2vh_2.4vh_rgba(0,0,0,0.45))]">
      <div className="h-[0.8vh] shrink-0" style={PERFORATION} />
      <div className={`relative max-h-[86vh] min-h-0 ${SCROLL}`} style={TEXTURE}>
        <div className="flex items-center gap-[1.2vh] px-[2.4vh] py-[2vh] text-white" style={{ background: brand }}>
          {invoice.brandLogo && <RemoteImage src={invoice.brandLogo} fallback={null} className="size-[4.4vh] shrink-0 rounded-[0.8vh] bg-white object-cover" />}
          <span className="min-w-0 text-[2.4vh] leading-[2.8vh] font-extrabold break-words">{invoice.senderLabel}</span>
        </div>

        <div className="relative px-[2.4vh] pt-[2vh] pb-[1.6vh]">
          {stamp && (
            <span
              className="pointer-events-none absolute top-[1.6vh] right-[2vh] rounded-[0.6vh] border-[0.35vh] px-[1.2vh] py-[0.4vh] text-[2.4vh] leading-none font-black tracking-[0.12em] uppercase opacity-[0.45] -rotate-14"
              style={{ color: stamp.color, borderColor: stamp.color }}
            >
              {lang(stamp.key)}
            </span>
          )}
          <div className="text-[2vh] leading-none font-black tracking-[0.3em] uppercase">{lang("UI_BILLING_PAPER_TITLE")}</div>
          <div className="mt-[0.6vh] text-[1.3vh] font-semibold tabular-nums" style={{ color: PAPER.muted }}>
            {invoice.ref} · {lang(state.langKey, ...state.args)}
          </div>

          <Dashed />
          <Line label={lang("UI_BILLING_DATE")} value={formatBankDate(invoice.createdAt)} />
          {due && dueInfo && <Line label={lang("UI_BILLING_DUE_AT")} value={formatBankDate(due)} sub={lang(dueInfo.key, dueInfo.value)} />}
          {invoice.paidAt && <Line label={lang("UI_BILLING_PAID_AT")} value={formatBankDate(invoice.paidAt)} />}
          <Line label={lang("UI_BILLING_TO")} value={invoice.receiverName} />
          <Line label={lang("UI_BILLING_ISSUED_BY")} value={invoice.issuerName} />

          <Dashed />
          <ItemLines invoice={invoice} />
          <Dashed />
          <Totals invoice={invoice} />
          <Installments invoice={invoice} />
          <Refunds invoice={invoice} />

          {invoice.note && (
            <>
              <Dashed />
              <Caption>{lang("UI_BILLING_NOTE")}</Caption>
              <p className="text-[1.3vh] leading-[1.8vh] break-words whitespace-pre-line">{invoice.note}</p>
            </>
          )}

          <Dispute invoice={invoice} />

          {invoice.signature && (
            <>
              <Dashed />
              <Caption>{lang("UI_BILLING_SIGNATURE")}</Caption>
              <SignatureSvg data={invoice.signature} stroke={PAPER.ink} className="h-[7vh] w-full" />
              <div className="border-t pt-[0.4vh] text-[1.15vh] tabular-nums" style={{ borderColor: PAPER.rule, color: PAPER.muted }}>
                {invoice.receiverName}
                {invoice.signedAt ? ` · ${formatBankDate(invoice.signedAt)}` : ""}
              </div>
            </>
          )}

          <Dashed />
          <div className="text-center text-[1.15vh] leading-[1.6vh] tabular-nums" style={{ color: PAPER.muted }}>
            {lang("UI_BILLING_PAPER_FOOTER")}
            <br />
            {formatBankDate(invoice.createdAt)}
          </div>
        </div>
      </div>
      <div className="h-[1.2vh] shrink-0" style={ZIGZAG} />
    </div>
  );
}
