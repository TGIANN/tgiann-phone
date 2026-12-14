import { useState } from "react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { resetDraft, setBillingBox, setBillingTab } from "@/store/billingSlice";
import { parseAmount } from "@/lib/bankFormat";
import { billingApi } from "@/components/apps/billing/billingApi";
import { useBillingToast, useDraftSender } from "@/components/apps/billing/useBilling";
import { draftItems, stepValid } from "@/components/apps/billing/create/wizard";

/** Sends the draft as an invoice; on success the draft resets and the Sent box opens. */
export function useSendInvoice() {
  const dispatch = useAppDispatch();
  const toast = useBillingToast();
  const draft = useAppSelector((s) => s.billing.draft);
  const limits = useAppSelector((s) => s.billing.limits);
  const sender = useDraftSender();
  const [busy, setBusy] = useState(false);

  const send = async () => {
    if (busy || !sender || !draft.recipient || !stepValid("review", draft, sender, limits)) return;
    const { terms } = draft;
    setBusy(true);
    try {
      const ok = toast(
        await billingApi.create({
          sender: { type: sender.type, id: sender.id },
          target: { kind: draft.recipient.kind, value: draft.recipient.value },
          items: draftItems(draft, sender).map((x) => ({ label: x.label.trim(), price: parseAmount(x.price), quantity: x.quantity })),
          note: draft.note.trim() || undefined,
          dueDays: terms.dueDays || undefined,
          installments: terms.installmentCount > 1 ? { count: terms.installmentCount, days: terms.installmentDays } : undefined,
          requireSignature: (limits.signatures && terms.requireSignature) || undefined,
          photos: terms.photos.length ? terms.photos : undefined,
        })
      );
      if (ok) {
        dispatch(resetDraft());
        dispatch(setBillingBox("sent"));
        dispatch(setBillingTab("invoices"));
      }
    } finally {
      setBusy(false);
    }
  };

  return { busy, send };
}
