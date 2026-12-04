import { useEffect, useState } from "react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { SettingsGroup } from "@/components/apps/bank/settingsParts";
import { billingApi } from "@/components/apps/billing/billingApi";
import InvoiceCard from "@/components/apps/billing/summary/InvoiceCard";
import type { BillingInvoice } from "@/types/billing";

const PREVIEW = 4;

/** Open disputes the player's job settles; refetched when a delta touches someone else's disputed invoice. */
function ResolveList() {
  const lang = useLang();
  const version = useAppSelector((s) => s.billing.disputesVersion);
  const [invoices, setInvoices] = useState<BillingInvoice[]>([]);
  useEffect(() => {
    let alive = true;
    billingApi
      .disputes()
      .then((res) => alive && setInvoices(res?.ok && res.invoices ? res.invoices : []))
      .catch(() => alive && setInvoices([]));
    return () => {
      alive = false;
    };
  }, [version]);
  if (invoices.length === 0) return null;
  return (
    <SettingsGroup title={`${lang("UI_BILLING_SUMMARY_TO_RESOLVE")} · ${invoices.length}`}>
      <InvoiceCard invoices={invoices.slice(0, PREVIEW)} remember />
    </SettingsGroup>
  );
}

export default function ResolveGroup() {
  const resolver = useAppSelector((s) => s.billing.limits.disputeResolver);
  return resolver ? <ResolveList /> : null;
}
