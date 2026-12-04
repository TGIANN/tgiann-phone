import { ReceiptText } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setBillingBox } from "@/store/billingSlice";
import { useLang } from "@/hooks/useLang";
import VirtualList from "@/components/VirtualList";
import { BANK_EMPTY } from "@/components/apps/bank/bankIcons";
import InvoiceRow, { INVOICE_ROW_H } from "@/components/apps/billing/InvoiceRow";
import Segmented from "@/components/apps/billing/Segmented";
import { useBillingLoadMore } from "@/components/apps/billing/useBilling";
import type { BillingBoxId, BillingInvoice } from "@/types/billing";
import EmptyState from "@/components/common/EmptyState";

/** Toolbar height (segmented control + gap); rows start under it and scroll beneath the header dim. */
const TOOLBAR_H = 34 + 12;

/** Invoices tab: Received / Sent switch, then the paged list of that box. */
export default function InvoicesPage({ topInset, onScroll }: { topInset: number; onScroll?: (e: React.UIEvent<HTMLElement>) => void }) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const box = useAppSelector((s) => s.billing.box);
  const invoices = useAppSelector((s) => s.billing.boxes[box].invoices);
  const { hasMore, loadMore } = useBillingLoadMore(box);
  const outgoing = box === "sent";

  return (
    <div className="absolute inset-0">
      <div className="absolute inset-x-[calc(var(--u)*12)] z-20" style={{ top: `calc(var(--u) * ${topInset})` }}>
        <Segmented<BillingBoxId>
          id="billing-box"
          value={box}
          onChange={(value) => dispatch(setBillingBox(value))}
          options={[
            { value: "received", label: lang("UI_BILLING_RECEIVED") },
            { value: "sent", label: lang("UI_BILLING_SENT") },
          ]}
        />
      </div>
      <VirtualList<BillingInvoice>
        key={box}
        items={invoices}
        getItemKey={(invoice) => invoice.id}
        estimateSize={INVOICE_ROW_H}
        paddingStart={TOOLBAR_H + topInset}
        paddingEnd={24}
        hasMore={hasMore}
        onLoadMore={loadMore}
        onScroll={onScroll}
        className="absolute inset-0 px-[calc(var(--u)*12)]"
        empty={
          <EmptyState icon={ReceiptText} theme={BANK_EMPTY} size="md" desc={lang(outgoing ? "UI_BILLING_EMPTY_SENT" : "UI_BILLING_EMPTY_RECEIVED")} style={{ paddingTop: `calc(var(--u) * ${TOOLBAR_H + topInset + 60})` }} />
        }
        renderItem={(invoice, index) => <InvoiceRow invoice={invoice} outgoing={outgoing} divider={index < invoices.length - 1} />}
      />
    </div>
  );
}
