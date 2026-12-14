import { useCallback, useEffect, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { senderKey, setBusinesses, setSenders, upsertBusiness } from "@/store/billingSlice";
import { billingApi } from "@/components/apps/billing/billingApi";
import { useBillingToast } from "@/components/apps/billing/useBilling";
import type { BillingBusiness, BillingBusinessSection, BillingPeriod, BillingStats } from "@/types/billing";

/** Businesses the player manages, fetched the first time the Business tab opens. */
export function useBusinessLoad() {
  const dispatch = useAppDispatch();
  const loaded = useAppSelector((s) => s.billing.businesses !== null);
  useEffect(() => {
    if (loaded) return;
    billingApi
      .business()
      .then((res) => dispatch(setBusinesses(res?.ok && res.businesses ? res.businesses : [])))
      .catch(() => dispatch(setBusinesses([])));
  }, [loaded, dispatch]);
}

export function useSelectedBusiness(): BillingBusiness | undefined {
  return useAppSelector((s) => s.billing.businesses?.find((x) => senderKey(x) === s.billing.businessKey));
}

/** Saves one section; the server answers with the fresh business, and the New tab's sender data is refreshed too. */
export function useBusinessSave() {
  const dispatch = useAppDispatch();
  const toast = useBillingToast();
  return useCallback(
    async (business: BillingBusiness, section: BillingBusinessSection, value: unknown, quiet = false) => {
      const res = await billingApi.businessSave(business.type, business.id, section, value);
      if (res?.business) dispatch(upsertBusiness(res.business));
      if (!res?.ok || !quiet) toast(res);
      if (res?.ok) {
        const fresh = await billingApi.senders();
        if (fresh?.ok && fresh.senders) dispatch(setSenders(fresh.senders));
      }
      return res?.ok === true;
    },
    [dispatch, toast]
  );
}

/** Stats of one business for a period; refetched when either changes. */
export function useBusinessStats(business: BillingBusiness | undefined, period: BillingPeriod) {
  const [result, setResult] = useState<{ key: string; stats: BillingStats | null } | null>(null);
  const key = business ? `${senderKey(business)}:${period}` : "";
  useEffect(() => {
    if (!business) return;
    let alive = true;
    billingApi
      .businessStats(business.type, business.id, period)
      .then((res) => alive && setResult({ key, stats: res?.ok && res.stats ? res.stats : null }))
      .catch(() => alive && setResult({ key, stats: null }));
    return () => {
      alive = false;
    };
  }, [business, period, key]);
  return result?.key === key ? { stats: result.stats, loading: false } : { stats: null, loading: true };
}
