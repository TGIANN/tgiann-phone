import type { BillingInvoice } from "@/types/billing";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** [due plural, due singular, late plural, late singular] per unit. */
const KEYS = {
  DAY: ["UI_BILLING_DUE_DAYS", "UI_BILLING_DUE_IN_DAY", "UI_BILLING_LATE_DAYS", "UI_BILLING_LATE_DAY"],
  HOUR: ["UI_BILLING_DUE_HOURS", "UI_BILLING_DUE_IN_HOUR", "UI_BILLING_LATE_HOURS", "UI_BILLING_LATE_HOUR"],
  MINUTE: ["UI_BILLING_DUE_MINUTES", "UI_BILLING_DUE_IN_MINUTE", "UI_BILLING_LATE_MINUTES", "UI_BILLING_LATE_MINUTE"],
} as const;

const pick = (late: boolean, unit: keyof typeof KEYS, value: number) => ({ key: KEYS[unit][(late ? 2 : 0) + (value === 1 ? 1 : 0)], value, late });

/** Lang key + value for "due in 3 days" / "2 hours late" style texts; `late` is true past the due time. */
export function dueText(dueAt: number, now = Date.now()): { key: string; value: number; late: boolean } {
  const diff = dueAt - now;
  const late = diff < 0;
  const abs = Math.abs(diff);
  if (abs >= DAY) return pick(late, "DAY", Math.round(abs / DAY));
  if (abs >= HOUR) return pick(late, "HOUR", Math.round(abs / HOUR));
  return pick(late, "MINUTE", Math.max(1, Math.round(abs / MINUTE)));
}

/** The next open installment of a split invoice, if any. */
export function nextInstallment(invoice: Pick<BillingInvoice, "installments">) {
  return (invoice.installments ?? []).find((part) => !part.paidAt) ?? null;
}

/** Due time the payer has to meet next: the open installment's, else the invoice's. */
export function nextDueAt(invoice: Pick<BillingInvoice, "dueAt" | "installments">): number | null {
  const part = nextInstallment(invoice);
  if (part) return part.dueAt;
  return typeof invoice.dueAt === "number" ? invoice.dueAt : null;
}

/** Unpaid and past its next due time. */
export function isOverdue(invoice: Pick<BillingInvoice, "status" | "dueAt" | "installments">, now = Date.now()): boolean {
  const dueAt = nextDueAt(invoice);
  return invoice.status === "unpaid" && dueAt !== null && dueAt < now;
}

/** What the payer still owes; old invoices carry no amountDue. */
export function amountDue(invoice: Pick<BillingInvoice, "total" | "amountDue">): number {
  return typeof invoice.amountDue === "number" ? invoice.amountDue : invoice.total;
}
