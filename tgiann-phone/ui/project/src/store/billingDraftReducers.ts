import type { PayloadAction } from "@reduxjs/toolkit";
import type { BillingDraftItem, BillingDraftTerms, BillingPriceItem, BillingRecipient } from "@/types/billing";
import { DEFAULT_LIMITS, LAST_STEP, emptyDraft, nextKey, type BillingState, type CreateStep } from "@/store/billingTypes";

/** New-tab wizard and draft editing reducers, spread into the billing slice. */
export const draftReducers = {
  addDraftFromList: (s: BillingState, a: PayloadAction<BillingPriceItem>) => {
    if (s.draft.items.length < s.limits.maxItems) s.draft.items.push({ key: nextKey(s.draft.items), label: a.payload.label, price: String(a.payload.price), quantity: 1, fromList: true, image: a.payload.image });
    s.pricePickerOpen = false;
  },
  setCreateStep: (s: BillingState, a: PayloadAction<CreateStep>) => {
    if (a.payload === s.createStep) return;
    s.createDirection = a.payload > s.createStep ? 1 : -1;
    s.createStep = a.payload;
  },
  nextCreateStep: (s: BillingState) => {
    if (s.createStep >= LAST_STEP) return;
    s.createDirection = 1;
    s.createStep = (s.createStep + 1) as CreateStep;
  },
  prevCreateStep: (s: BillingState) => {
    if (s.createStep <= 0) return;
    s.createDirection = -1;
    s.createStep = (s.createStep - 1) as CreateStep;
  },
  setDraftSender: (s: BillingState, a: PayloadAction<string>) => {
    if (s.draft.senderKey !== a.payload) s.draft.items = s.draft.items.filter((x) => !x.fromList);
    s.draft.senderKey = a.payload;
  },
  setDraftRecipient: (s: BillingState, a: PayloadAction<BillingRecipient | null>) => {
    s.draft.recipient = a.payload;
  },
  setDraftNote: (s: BillingState, a: PayloadAction<string>) => {
    s.draft.note = a.payload;
  },
  setDraftTerms: (s: BillingState, a: PayloadAction<Partial<BillingDraftTerms>>) => {
    Object.assign(s.draft.terms, a.payload);
  },
  addDraftPhotos: (s: BillingState, a: PayloadAction<string[]>) => {
    s.draft.terms.photos = [...s.draft.terms.photos, ...a.payload].slice(0, s.limits.maxPhotos ?? DEFAULT_LIMITS.maxPhotos);
  },
  removeDraftPhoto: (s: BillingState, a: PayloadAction<number>) => {
    s.draft.terms.photos = s.draft.terms.photos.filter((_, i) => i !== a.payload);
  },
  /** Replaces the item with the same key; key 0 (or an unknown key) adds it while under maxItems. */
  upsertDraftItem: (s: BillingState, a: PayloadAction<BillingDraftItem>) => {
    const index = a.payload.key === 0 ? -1 : s.draft.items.findIndex((x) => x.key === a.payload.key);
    if (index >= 0) s.draft.items[index] = a.payload;
    else if (s.draft.items.length < s.limits.maxItems) s.draft.items.push(a.payload.key === 0 ? { ...a.payload, key: nextKey(s.draft.items) } : a.payload);
  },
  updateDraftItem: (s: BillingState, a: PayloadAction<{ key: number; patch: Partial<Omit<BillingDraftItem, "key">> }>) => {
    const item = s.draft.items.find((x) => x.key === a.payload.key);
    if (item) Object.assign(item, a.payload.patch);
  },
  removeDraftItem: (s: BillingState, a: PayloadAction<number>) => {
    s.draft.items = s.draft.items.filter((x) => x.key !== a.payload);
  },
  resetDraft: (s: BillingState) => {
    const keep = s.draft.senderKey;
    s.draft = emptyDraft(s.limits.defaultDueDays ?? 0);
    s.draft.senderKey = keep;
    s.createStep = 0;
    s.createDirection = 1;
  },
};
