import { useCallback, useEffect, useRef } from "react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { appendBox, rememberInvoice, senderKey, setBillingData } from "@/store/billingSlice";
import { addNotification } from "@/store/notifSlice";
import { useLang } from "@/hooks/useLang";
import { formatMoney } from "@/lib/money";
import { billingApi } from "@/components/apps/billing/billingApi";
import type { BillingBoxId, BillingInvoice, BillingResult, BillingSender } from "@/types/billing";

/** Snapshot once per session; deltas keep it fresh afterwards. */
export function useBillingLoad() {
  const dispatch = useAppDispatch();
  const loaded = useAppSelector((s) => s.billing.loaded);
  useEffect(() => {
    if (loaded) return;
    billingApi
      .data()
      .then((res) => {
        if (res?.ok) dispatch(setBillingData(res));
      })
      .catch(() => {});
  }, [loaded, dispatch]);
}

/** Next page of a box when the list nears its end. */
export function useBillingLoadMore(box: BillingBoxId) {
  const dispatch = useAppDispatch();
  const length = useAppSelector((s) => s.billing.boxes[box].invoices.length);
  const hasMore = useAppSelector((s) => s.billing.boxes[box].hasMore);
  const busy = useRef(false);
  const loadMore = useCallback(() => {
    if (busy.current || !hasMore) return;
    busy.current = true;
    billingApi
      .list(box, length)
      .then((res) => {
        if (res?.ok && res.invoices) dispatch(appendBox({ box, invoices: res.invoices, hasMore: res.hasMore === true }));
      })
      .catch(() => {})
      .finally(() => {
        busy.current = false;
      });
  }, [box, length, hasMore, dispatch]);
  return { hasMore, loadMore };
}

/** An invoice from the loaded boxes, fetched by id when it is not there (opened from a notification). */
export function useInvoice(id: number | null): BillingInvoice | undefined {
  const dispatch = useAppDispatch();
  const invoice = useAppSelector((s) => {
    if (id === null) return undefined;
    return s.billing.boxes.received.invoices.find((x) => x.id === id) ?? s.billing.boxes.sent.invoices.find((x) => x.id === id) ?? s.billing.extra[id];
  });
  useEffect(() => {
    if (id === null || invoice) return;
    billingApi
      .invoice(id)
      .then((res) => {
        if (res?.ok && res.invoice) dispatch(rememberInvoice(res.invoice));
      })
      .catch(() => {});
  }, [id, invoice, dispatch]);
  return invoice;
}

export function useDraftSender(): BillingSender | undefined {
  return useAppSelector((s) => s.billing.senders.find((x) => senderKey(x) === s.billing.draft.senderKey));
}

/** Server answers carry lang keys: shown as a Billing notification on the pulse. */
export function useBillingToast() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  return useCallback(
    (result: BillingResult | undefined) => {
      const key = result?.message ?? result?.error ?? "UI_BILLING_MSG_FAILED";
      // numeric params are amounts: shown in the server currency
      const params = (result?.params ?? []).map((p) => (typeof p === "number" ? formatMoney(p) : p));
      dispatch(addNotification({ app: "billing", title: lang("UI_BILLING_TITLE"), message: lang(key, ...params) }));
      return result?.ok === true;
    },
    [dispatch, lang]
  );
}
