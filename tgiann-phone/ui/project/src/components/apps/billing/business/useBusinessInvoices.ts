import { useCallback, useEffect, useRef, useState } from "react";
import { useSlowFetch } from "@/hooks/useSlowFetch";
import { billingApi } from "@/components/apps/billing/billingApi";
import type { BillingBusiness, BillingBusinessFilter, BillingBusinessInvoiceCounts, BillingInvoice } from "@/types/billing";

const SEARCH_DELAY = 300;

interface Page {
  key: string;
  filter: BillingBusinessFilter;
  search: string;
  invoices: BillingInvoice[];
  hasMore: boolean;
  counts: BillingBusinessInvoiceCounts;
}

const EMPTY_COUNTS: BillingBusinessInvoiceCounts = { all: 0, open: 0, paid: 0, closed: 0 };

/**
 * Paged invoices of one business for a filter and a search text (debounced); the counts follow the search.
 * Another filter or search keeps the last page on screen until the new one lands; `firstLoad` is only true before any page.
 */
export function useBusinessInvoices(business: BillingBusiness, filter: BillingBusinessFilter, query: string) {
  const [search, setSearch] = useState(query);
  useEffect(() => {
    const id = window.setTimeout(() => setSearch(query.trim()), SEARCH_DELAY);
    return () => window.clearTimeout(id);
  }, [query]);

  const key = `${business.type}:${business.id}:${filter}:${search}`;
  const [page, setPage] = useState<Page | null>(null);
  const busy = useRef(false);

  useEffect(() => {
    let alive = true;
    billingApi
      .businessInvoices(business.type, business.id, filter, search, 0)
      .then((res) => alive && setPage({ key, filter, search, invoices: res?.invoices ?? [], hasMore: res?.hasMore === true, counts: res?.counts ?? EMPTY_COUNTS }))
      .catch(() => alive && setPage({ key, filter, search, invoices: [], hasMore: false, counts: EMPTY_COUNTS }));
    return () => {
      alive = false;
    };
  }, [business.type, business.id, filter, search, key]);

  const fetching = page?.key !== key;
  const dim = useSlowFetch(fetching && page !== null, key);

  const loadMore = useCallback(() => {
    if (!page || page.key !== key || !page.hasMore || busy.current) return;
    busy.current = true;
    billingApi
      .businessInvoices(business.type, business.id, filter, search, page.invoices.length)
      .then((res) => {
        if (!res?.ok) return;
        setPage((prev) => {
          if (!prev || prev.key !== key) return prev;
          const known = new Set(prev.invoices.map((x) => x.id));
          return { ...prev, invoices: [...prev.invoices, ...(res.invoices ?? []).filter((x) => !known.has(x.id))], hasMore: res.hasMore === true };
        });
      })
      .catch(() => {})
      .finally(() => {
        busy.current = false;
      });
  }, [page, business.type, business.id, filter, search, key]);

  return {
    invoices: page?.invoices ?? [],
    hasMore: page?.hasMore ?? false,
    counts: page?.counts ?? EMPTY_COUNTS,
    shownFilter: page?.filter ?? filter,
    shownSearch: page?.search ?? search,
    firstLoad: page === null,
    fetching,
    dim,
    loadMore,
  };
}
