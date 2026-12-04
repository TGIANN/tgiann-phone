import { useLayoutEffect, useRef, useState } from "react";
import { ReceiptText, Search } from "lucide-react";
import { useAppDispatch } from "@/app/hooks";
import { setBusinessScreen } from "@/store/billingSlice";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import VirtualList from "@/components/VirtualList";
import BankScreen, { SUB_SCREEN_TOP } from "@/components/apps/bank/BankScreen";
import { BANK_EMPTY } from "@/components/apps/bank/bankIcons";
import { PillField } from "@/components/apps/bank/fields";
import Segmented from "@/components/apps/billing/Segmented";
import BusinessInvoiceRow, { BUSINESS_INVOICE_ROW_H } from "@/components/apps/billing/business/BusinessInvoiceRow";
import { useSelectedBusiness } from "@/components/apps/billing/business/useBusiness";
import { useBusinessInvoices } from "@/components/apps/billing/business/useBusinessInvoices";
import type { BillingBusiness, BillingBusinessFilter, BillingInvoice } from "@/types/billing";
import EmptyState from "@/components/common/EmptyState";

/** Search pill + filter under the bar; rows start below both and scroll beneath the header dim. */
const TOOLBAR_H = 42 + 10 + 34 + 12;
const FILTERS: BillingBusinessFilter[] = ["all", "open", "paid", "closed"];
const FILTER_LANG: Record<BillingBusinessFilter, string> = { all: "UI_BILLING_BIZ_FILTER_ALL", open: "UI_BILLING_BIZ_FILTER_OPEN", paid: "UI_BILLING_BIZ_FILTER_PAID", closed: "UI_BILLING_BIZ_FILTER_CLOSED" };

function List({ business }: { business: BillingBusiness }) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const [filter, setFilter] = useState<BillingBusinessFilter>("all");
  const [query, setQuery] = useState("");
  const { invoices, hasMore, counts, shownFilter, shownSearch, firstLoad, fetching, dim, loadMore } = useBusinessInvoices(business, filter, query);
  const scrollEl = useRef<HTMLDivElement | null>(null);
  const listFilter = useRef(shownFilter);

  useLayoutEffect(() => {
    if (listFilter.current === shownFilter) return;
    listFilter.current = shownFilter;
    if (scrollEl.current) scrollEl.current.scrollTop = 0;
  }, [shownFilter]);

  return (
    <BankScreen edgeHeight={SUB_SCREEN_TOP + TOOLBAR_H + 20} title={lang("UI_BILLING_BIZ_INVOICES")} onBack={() => dispatch(setBusinessScreen(null))}>
      {(onScroll) => (
        <div className="absolute inset-0">
          <div className="absolute inset-x-[calc(var(--u)*12)] z-20 flex flex-col gap-[calc(var(--u)*10)]" style={{ top: `calc(var(--u) * ${SUB_SCREEN_TOP})` }}>
            <PillField icon={Search} className="bg-[#171717]">
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={lang("UI_BILLING_BIZ_INV_SEARCH")} className="min-w-0 flex-1 bg-transparent text-[calc(var(--u)*15)] text-white outline-none placeholder:text-[rgba(255,255,255,0.4)]" />
            </PillField>
            <Segmented<BillingBusinessFilter> value={filter} onChange={setFilter} options={FILTERS.map((f) => ({ value: f, label: lang(FILTER_LANG[f], counts[f]) }))} />
          </div>
          <VirtualList<BillingInvoice>
            items={invoices}
            loading={firstLoad || (fetching && invoices.length > 0)}
            getItemKey={(invoice) => invoice.id}
            estimateSize={BUSINESS_INVOICE_ROW_H}
            paddingStart={SUB_SCREEN_TOP + TOOLBAR_H}
            paddingEnd={40}
            hasMore={hasMore}
            onLoadMore={loadMore}
            onScroll={onScroll}
            scrollElRef={scrollEl}
            className={cn("absolute inset-0 px-[calc(var(--u)*6)] transition-opacity duration-300", dim && "opacity-55")}
            empty={
              <EmptyState icon={ReceiptText} theme={BANK_EMPTY} size="md" desc={lang(shownSearch ? "UI_BILLING_BIZ_INV_NO_MATCH" : "UI_BILLING_BIZ_INV_EMPTY")} style={{ paddingTop: `calc(var(--u) * ${SUB_SCREEN_TOP + TOOLBAR_H + 50})` }} />
            }
            renderItem={(invoice, index) => <BusinessInvoiceRow invoice={invoice} divider={index < invoices.length - 1} />}
          />
        </div>
      )}
    </BankScreen>
  );
}

/** Every invoice sent in the business name: who got it, which employee sent it, amount and status; search and status filter. */
export default function BusinessInvoicesScreen() {
  const business = useSelectedBusiness();
  if (!business) return null;
  return <List key={`${business.type}:${business.id}`} business={business} />;
}
