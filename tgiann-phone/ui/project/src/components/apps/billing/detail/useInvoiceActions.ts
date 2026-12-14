import { useState } from "react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { formatBankMoney } from "@/lib/bankFormat";
import { amountDue, nextInstallment } from "@/lib/dueTime";
import { canManageInvoice, canResolveDispute, isInvoiceStaff } from "@/components/apps/billing/billingUtils";
import { useBillingToast } from "@/components/apps/billing/useBilling";
import { billingApi, type BillingResolution } from "@/components/apps/billing/billingApi";
import type { BillingInvoice, BillingPayOption, BillingResult } from "@/types/billing";

export type InvoiceSheet = "refund" | "dispute" | "resolve";

/** Money collected so far; legacy paid rows carry no paid amount and count as fully paid. */
export function paidOf(invoice: BillingInvoice) {
  const paid = invoice.paidAmount ?? 0;
  if (paid > 0) return paid;
  return invoice.status === "paid" || invoice.status === "refunded" ? invoice.total + (invoice.penalty ?? 0) : 0;
}

/** Everything the detail screen can do with one invoice: permissions, sheet/dialog state and the server calls. */
export function useInvoiceActions(invoice: BillingInvoice | undefined) {
  const lang = useLang();
  const toast = useBillingToast();
  const citizenid = useAppSelector((s) => s.billing.citizenid);
  const senders = useAppSelector((s) => s.billing.senders);
  const limits = useAppSelector((s) => s.billing.limits);
  const [busy, setBusy] = useState(false);
  const [paying, setPaying] = useState(false);
  const [confirm, setConfirm] = useState<"cancel" | "decline" | null>(null);
  const [signing, setSigning] = useState<"accept" | "pay" | null>(null);
  const [signed, setSigned] = useState<{ id: number; data: string } | null>(null);
  const [sheet, setSheet] = useState<InvoiceSheet | null>(null);

  const run = async (action: () => Promise<BillingResult | undefined>) => {
    if (busy) return false;
    setBusy(true);
    try {
      const result = await action();
      // the server refused the signature: the next attempt signs again
      if (result?.error === "UI_BILLING_MSG_SIGNATURE_REQUIRED") setSigned(null);
      return toast(result);
    } finally {
      setBusy(false);
    }
  };

  const status = invoice?.status;
  const mine = invoice?.receiverCitizenid === citizenid;
  const manage = invoice ? canManageInvoice(invoice, citizenid, senders) : false;
  const paid = invoice ? paidOf(invoice) : 0;
  const refundable = Math.max(0, paid - (invoice?.refundedAmount ?? 0));

  const canAnswer = mine && status === "pending";
  const canPay = mine && status === "unpaid";
  const canDispute = canPay && limits.disputes === true && !invoice?.dispute;
  const canCancel = manage && (status === "pending" || status === "unpaid");
  const canPrint = !!invoice && (invoice.status === "pending" || invoice.status === "unpaid") && isInvoiceStaff(invoice, citizenid, senders) && limits.paperItem === true;
  const canRefund = manage && status === "paid" && limits.refunds === true && refundable > 0;
  const canResolve = !!invoice && status === "disputed" && canResolveDispute(invoice, citizenid, senders, limits);

  const signature = invoice && signed?.id === invoice.id ? signed.data : undefined;
  const needsSignature = !!invoice?.requireSignature && !invoice.signature && !invoice.signedAt && !signature;
  const part = invoice ? nextInstallment(invoice) : null;
  const payNow = part ? part.amount + part.penalty : invoice ? amountDue(invoice) : 0;
  const payLabel = needsSignature ? `${lang("UI_BILLING_SIGNATURE_PAY")} · ${formatBankMoney(payNow)}` : part ? `${lang("UI_BILLING_PAY_INSTALLMENT", part.seq)} · ${formatBankMoney(payNow)}` : lang("UI_BILLING_PAY", formatBankMoney(payNow));

  const accept = (data = signature) => {
    if (!invoice) return;
    if (!data && needsSignature) return setSigning("accept");
    void run(() => billingApi.respond(invoice.id, true, data));
  };

  const openPay = () => (needsSignature ? setSigning("pay") : setPaying(true));

  const pay = (option: BillingPayOption) => {
    if (!invoice) return;
    setPaying(false);
    void run(() => billingApi.pay(invoice.id, option.id, signature));
  };

  const onSigned = (data: string) => {
    const next = signing;
    setSigning(null);
    if (!invoice) return;
    setSigned({ id: invoice.id, data });
    if (next === "accept") accept(data);
    if (next === "pay") setPaying(true);
  };

  const submitSheet = async (action: (id: number) => Promise<BillingResult | undefined>) => {
    if (!invoice) return;
    if (await run(() => action(invoice.id))) setSheet(null);
  };

  const refund = (amount: number, reason: string) => void submitSheet((id) => billingApi.refund(id, amount, reason.trim()));
  const dispute = (reason: string) => void submitSheet((id) => billingApi.dispute(id, reason.trim()));
  const resolve = (resolution: BillingResolution, note: string, newTotal?: number) => void submitSheet((id) => billingApi.resolve(id, resolution, note.trim(), newTotal));

  const cancelRefund = status === "unpaid" ? refundable : 0;
  const confirmMessage = confirm === "decline" ? lang("UI_BILLING_DECLINE_DESC") : cancelRefund > 0 ? lang("UI_BILLING_CANCEL_REFUND_MSG", formatBankMoney(cancelRefund)) : lang("UI_BILLING_CANCEL_DESC");

  const print = () => {
    if (invoice) void run(() => billingApi.print(invoice.id));
  };

  const confirmAction = () => {
    const action = confirm;
    setConfirm(null);
    if (!invoice) return;
    if (action === "cancel") void run(() => billingApi.cancel(invoice.id));
    if (action === "decline") void run(() => billingApi.respond(invoice.id, false));
  };

  return {
    busy,
    paying,
    setPaying,
    confirm,
    setConfirm,
    confirmMessage,
    confirmAction,
    signing,
    setSigning,
    sheet,
    setSheet,
    paid,
    refundable,
    can: { answer: canAnswer, pay: canPay, dispute: canDispute, cancel: canCancel, print: canPrint, refund: canRefund, resolve: canResolve },
    needsSignature,
    part,
    payNow,
    payLabel,
    accept,
    openPay,
    pay,
    onSigned,
    refund,
    dispute,
    resolve,
    print,
  };
}

export type InvoiceActionsState = ReturnType<typeof useInvoiceActions>;
