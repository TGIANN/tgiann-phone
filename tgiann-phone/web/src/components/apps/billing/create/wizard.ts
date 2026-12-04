import type { BillingDraft } from "@/store/billingSlice";
import type { BillingDraftItem, BillingLimits, BillingSender } from "@/types/billing";
import { draftTotal, itemLabelInvalid, itemPriceInvalid, recipientInvalid, termsInvalid, vatOf } from "@/components/apps/billing/billingUtils";

export const WIZARD_STEPS = ["recipient", "items", "details", "review"] as const;
export type WizardStep = (typeof WIZARD_STEPS)[number];

/** Dots row + title, in u. */
export const WIZARD_HEADER_H = 78;
/** Back / Next bar, in u. */
export const WIZARD_FOOTER_H = 74;

export const STEP_TITLE_KEY: Record<WizardStep, string> = {
  recipient: "UI_BILLING_STEP_RECIPIENT",
  items: "UI_BILLING_STEP_ITEMS",
  details: "UI_BILLING_STEP_DETAILS",
  review: "UI_BILLING_STEP_REVIEW",
};

/** Items that count: list-only senders ignore free items. */
export function draftItems(draft: BillingDraft, sender: BillingSender | undefined): BillingDraftItem[] {
  return sender?.listOnly ? draft.items.filter((x) => x.fromList) : draft.items;
}

/** Subtotal, VAT on top, the player's commission and whether the total passes the limit. */
export function draftMoney(draft: BillingDraft, sender: BillingSender | undefined, limits: BillingLimits) {
  const subtotal = draftTotal(draftItems(draft, sender));
  const vat = vatOf(subtotal, sender?.vatRate);
  const total = subtotal + vat;
  const commission = sender && sender.type !== "player" ? Math.floor((subtotal * (sender.commission ?? 0)) / 100) : 0;
  return { subtotal, vat, total, commission, overLimit: total > limits.maxAmount };
}

export function stepValid(step: WizardStep, draft: BillingDraft, sender: BillingSender | undefined, limits: BillingLimits): boolean {
  switch (step) {
    case "recipient":
      return Boolean(sender) && !recipientInvalid(draft.recipient);
    case "items": {
      const items = draftItems(draft, sender);
      return items.length > 0 && items.every((x) => !itemLabelInvalid(x) && !itemPriceInvalid(x)) && !draftMoney(draft, sender, limits).overLimit;
    }
    case "details":
      return !termsInvalid(draft.terms, limits);
    case "review":
      return stepValid("recipient", draft, sender, limits) && stepValid("items", draft, sender, limits) && stepValid("details", draft, sender, limits);
  }
}
