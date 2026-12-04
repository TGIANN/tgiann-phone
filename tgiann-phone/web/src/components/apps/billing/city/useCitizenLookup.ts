import { useEffect, useState } from "react";
import { useDebouncedValue } from "@tanstack/react-pacer/debouncer";
import { useSlowFetch } from "@/hooks/useSlowFetch";
import { billingApi } from "@/components/apps/billing/billingApi";
import type { BillingCitizen, BillingInvoice, BillingSummary } from "@/types/billing";

const NO_CITIZENS: BillingCitizen[] = [];
const IDLE = { query: "", citizens: NO_CITIZENS };

/**
 * Citizens matching the typed text (200 ms debounce); an empty text asks nothing.
 * While a new text is being searched the last answer (or the hint) stays on screen; `dim` once it takes long.
 */
export function useCitizenSearch(search: string) {
  const [debounced] = useDebouncedValue(search, { wait: 200 });
  const query = debounced.trim();
  const [result, setResult] = useState<{ query: string; citizens: BillingCitizen[] } | null>(null);

  useEffect(() => {
    if (!query) return;
    let alive = true;
    billingApi
      .citizens(query)
      .then((res) => alive && setResult({ query, citizens: res?.ok && res.citizens ? res.citizens : [] }))
      .catch(() => alive && setResult({ query, citizens: [] }));
    return () => {
      alive = false;
    };
  }, [query]);

  const current = !query ? IDLE : result?.query === query ? result : null;
  const [shown, setShown] = useState(IDLE);
  if (current && current !== shown) setShown(current);
  const dim = useSlowFetch(current === null, query);
  return { ...(current ?? shown), dim };
}

interface Debts {
  summary: BillingSummary;
  invoices: BillingInvoice[];
}

/** A citizen's open invoices and totals; null while loading. */
export function useCitizenDebts(citizenid: string) {
  const [debts, setDebts] = useState<{ citizenid: string; data: Debts } | null>(null);

  useEffect(() => {
    let alive = true;
    const empty: Debts = { summary: { unpaidCount: 0, unpaidTotal: 0, pendingCount: 0 }, invoices: [] };
    billingApi
      .citizenDebts(citizenid)
      .then((res) => alive && setDebts({ citizenid, data: res?.ok ? { summary: res.summary ?? empty.summary, invoices: res.invoices ?? [] } : empty }))
      .catch(() => alive && setDebts({ citizenid, data: empty }));
    return () => {
      alive = false;
    };
  }, [citizenid]);

  return debts?.citizenid === citizenid ? debts.data : null;
}
