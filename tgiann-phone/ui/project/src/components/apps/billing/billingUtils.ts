import { AlarmClock, Building2, CircleCheck, CircleX, Clock3, Hourglass, Landmark, MessageSquareWarning, Undo2, UserRound, type LucideIcon } from "lucide-react";
import { BANK } from "@/components/apps/bank/bankIcons";
import { senderKey } from "@/store/billingSlice";
import { parseAmount } from "@/lib/bankFormat";
import { isOverdue, nextInstallment } from "@/lib/dueTime";
import type { BillingDraftItem, BillingDraftTerms, BillingInvoice, BillingLimits, BillingRecipient, BillingSender, BillingSenderType, BillingStatus } from "@/types/billing";

export const STATUS: Record<BillingStatus, { color: string; langKey: string; icon: LucideIcon }> = {
  pending: { color: "#ff9f0a", langKey: "UI_BILLING_STATUS_PENDING", icon: Hourglass },
  unpaid: { color: BANK.red, langKey: "UI_BILLING_STATUS_UNPAID", icon: Clock3 },
  paid: { color: BANK.green, langKey: "UI_BILLING_STATUS_PAID", icon: CircleCheck },
  declined: { color: BANK.text50, langKey: "UI_BILLING_STATUS_DECLINED", icon: CircleX },
  cancelled: { color: BANK.text50, langKey: "UI_BILLING_STATUS_CANCELLED", icon: CircleX },
  disputed: { color: "#ff9f0a", langKey: "UI_BILLING_STATUS_DISPUTED", icon: MessageSquareWarning },
  refunded: { color: BANK.text50, langKey: "UI_BILLING_STATUS_REFUNDED", icon: Undo2 },
};

/** Derived look for unpaid invoices past their due time. */
export const OVERDUE_STATUS = { color: BANK.red, langKey: "UI_BILLING_STATUS_OVERDUE", icon: AlarmClock as LucideIcon };

export interface InvoiceState {
  color: string;
  langKey: string;
  args: (string | number)[];
  icon: LucideIcon;
}

/** What the status pill says: split invoices report the installment progress, a late part or a late invoice turns red. */
export function invoiceState(invoice: Pick<BillingInvoice, "status" | "dueAt" | "installments">, now = Date.now()): InvoiceState {
  const parts = invoice.installments ?? [];
  if (invoice.status === "unpaid" && parts.length > 1) {
    const next = nextInstallment(invoice);
    if (next && next.dueAt < now) return { color: BANK.red, langKey: "UI_BILLING_STATUS_PART_DUE", args: [next.seq], icon: AlarmClock };
    const paid = parts.filter((part) => part.paidAt).length;
    return { color: "#ff9f0a", langKey: "UI_BILLING_STATUS_PARTS", args: [paid, parts.length], icon: Clock3 };
  }
  if (isOverdue(invoice, now)) return { ...OVERDUE_STATUS, args: [] };
  return { ...STATUS[invoice.status], args: [] };
}

export const SENDER_ICON: Record<BillingSenderType, LucideIcon> = { player: UserRound, job: Building2, ownable: Building2, city: Landmark };

/** Pay option kinds (tgiann-bank account types, framework money types) to their label keys. */
export const KIND_LANG: Record<string, string> = {
  cash: "UI_BILLING_KIND_CASH",
  bank: "UI_BILLING_KIND_BANK",
  player_main: "UI_BILLING_KIND_PLAYER_MAIN",
  player_shared: "UI_BILLING_KIND_PLAYER_SHARED",
  job: "UI_BILLING_KIND_JOB",
  gang: "UI_BILLING_KIND_GANG",
  ownable: "UI_BILLING_KIND_OWNABLE",
};

/** True when the viewer issued the invoice or may cancel any invoice of the name it was issued as. */
/** Issuer, personal sender, or any staff member who may bill for the sender business. */
export function isInvoiceStaff(invoice: BillingInvoice, citizenid: string | null, senders: BillingSender[]) {
  if (invoice.issuerCitizenid === citizenid) return true;
  if (invoice.senderType === "player") return invoice.senderId === citizenid;
  const key = senderKey({ type: invoice.senderType, id: invoice.senderId });
  return senders.some((s) => senderKey(s) === key);
}

export function canManageInvoice(invoice: BillingInvoice, citizenid: string | null, senders: BillingSender[]) {
  if (invoice.issuerCitizenid === citizenid) return true;
  if (invoice.senderType === "player") return invoice.senderId === citizenid;
  const key = senderKey({ type: invoice.senderType, id: invoice.senderId });
  return senders.some((s) => senderKey(s) === key && s.cancelAny === true);
}

/** Issuer, a cancelAny holder of the sender name, or a player whose job settles disputes. */
export function canResolveDispute(invoice: BillingInvoice, citizenid: string | null, senders: BillingSender[], limits: Pick<BillingLimits, "disputeResolver">) {
  if (invoice.receiverCitizenid === citizenid) return false;
  if (invoice.issuerCitizenid === citizenid || limits.disputeResolver) return true;
  const key = senderKey({ type: invoice.senderType, id: invoice.senderId });
  return senders.some((s) => senderKey(s) === key && s.cancelAny === true);
}

/** Declined, cancelled and fully refunded invoices show a struck-through amount. */
export const invoiceMuted = (invoice: Pick<BillingInvoice, "status">) => invoice.status === "declined" || invoice.status === "cancelled" || invoice.status === "refunded";

/** Sum of the draft's filled lines. */
export function draftTotal(items: BillingDraftItem[]) {
  return items.reduce((sum, item) => sum + parseAmount(item.price) * item.quantity, 0);
}

/** VAT on top of a subtotal, rounded like the server. */
export function vatOf(subtotal: number, rate: number | undefined) {
  if (!rate || rate <= 0) return 0;
  return Math.floor((subtotal * rate) / 100 + 0.5);
}

/** Old invoices have no subtotal: everything was the total. */
export function invoiceSubtotal(invoice: BillingInvoice) {
  return invoice.subtotal && invoice.subtotal > 0 ? invoice.subtotal : invoice.total - (invoice.vat ?? 0);
}

/** "12.5" / "10" without trailing zeros; the lang key UI_BILLING_PERCENT places the sign. */
export function percentNumber(value: number) {
  return String(Number(value.toFixed(2)));
}

/** Preset brand colors for the Business tab. */
export const BRAND_COLORS = ["#36ff9f", "#2f69ff", "#e52323", "#ff9f0a", "#ffd60a", "#bf5af2", "#ff375f", "#64d2ff", "#ac8e68", "#ffffff"];

/** Shortest phone number the recipient field accepts when typed by hand. */
const MIN_NUMBER_DIGITS = 7;

export const recipientInvalid = (recipient: BillingRecipient | null) => !recipient || (!recipient.picked && recipient.kind === "number" && recipient.value.length < MIN_NUMBER_DIGITS);
export const itemLabelInvalid = (item: BillingDraftItem) => item.label.trim() === "";
export const itemPriceInvalid = (item: BillingDraftItem) => parseAmount(item.price) <= 0;

/** Longest gap between installments the stepper offers. */
export const INSTALLMENT_MAX_DAYS = 90;

export const dueDaysInvalid = (terms: BillingDraftTerms, limits: BillingLimits) => !Number.isInteger(terms.dueDays) || terms.dueDays < 0 || terms.dueDays > (limits.maxDueDays ?? 0);
export const installmentsInvalid = (terms: BillingDraftTerms, limits: BillingLimits) =>
  terms.installmentCount < 1 || terms.installmentCount > Math.max(1, limits.installmentsMax ?? 1) || (terms.installmentCount > 1 && (terms.installmentDays < (limits.installmentMinDays ?? 1) || terms.installmentDays > INSTALLMENT_MAX_DAYS));
export const termsInvalid = (terms: BillingDraftTerms, limits: BillingLimits) => dueDaysInvalid(terms, limits) || installmentsInvalid(terms, limits);

/** Fullscreen viewer id base for draft photos: -(base + index). */
export const DRAFT_PHOTO_ID_BASE = 900000;
