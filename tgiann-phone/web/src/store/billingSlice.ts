import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { BillingBoxId, BillingBusiness, BillingBusinessScreen, BillingDataPayload, BillingDelta, BillingInvoice, BillingSender, BillingTab } from "@/types/billing";
import { emptyDraft, initialState, senderKey, type BillingCitizenRef } from "@/store/billingTypes";
import { applyBillingData, applyDelta, assignSenders, normalizeBusiness, putBusiness } from "@/store/billingHelpers";
import { draftReducers } from "@/store/billingDraftReducers";

export { senderKey, type BillingCitizenRef, type BillingDraft, type CreateStep } from "@/store/billingTypes";

const slice = createSlice({
  name: "billing",
  initialState,
  reducers: {
    setBillingData: (s, a: PayloadAction<BillingDataPayload>) => {
      applyBillingData(s, a.payload);
    },
    invalidateBilling: (s) => {
      s.loaded = false;
      s.extra = {};
      s.openInvoiceId = null;
      s.draft = emptyDraft(s.limits.defaultDueDays ?? 0);
      s.createStep = 0;
      s.createDirection = 1;
      s.businesses = null;
      s.businessScreen = null;
      s.pricePickerOpen = false;
      s.citizenLookupOpen = false;
      s.citizenDebts = null;
      s.payAllOpen = false;
    },
    setBusinesses: (s, a: PayloadAction<BillingBusiness[]>) => {
      s.businesses = a.payload.map(normalizeBusiness);
      if (!s.businesses.some((x) => senderKey(x) === s.businessKey)) s.businessKey = s.businesses[0] ? senderKey(s.businesses[0]) : null;
    },
    upsertBusiness: (s, a: PayloadAction<BillingBusiness>) => {
      putBusiness(s, a.payload);
    },
    selectBusiness: (s, a: PayloadAction<string>) => {
      s.businessKey = a.payload;
    },
    setBusinessScreen: (s, a: PayloadAction<BillingBusinessScreen | null>) => {
      s.businessScreen = a.payload;
    },
    setCitizenLookupOpen: (s, a: PayloadAction<boolean>) => {
      s.citizenLookupOpen = a.payload;
      if (!a.payload) s.citizenDebts = null;
    },
    openCitizenDebts: (s, a: PayloadAction<BillingCitizenRef | null>) => {
      s.citizenDebts = a.payload;
    },
    setPayAllOpen: (s, a: PayloadAction<boolean>) => {
      s.payAllOpen = a.payload;
    },
    setPricePickerOpen: (s, a: PayloadAction<boolean>) => {
      s.pricePickerOpen = a.payload;
    },
    setSenders: (s, a: PayloadAction<BillingSender[]>) => {
      assignSenders(s, a.payload);
    },
    appendBox: (s, a: PayloadAction<{ box: BillingBoxId; invoices: BillingInvoice[]; hasMore: boolean }>) => {
      const target = s.boxes[a.payload.box];
      const known = new Set(target.invoices.map((x) => x.id));
      for (const invoice of a.payload.invoices) if (!known.has(invoice.id)) target.invoices.push(invoice);
      target.hasMore = a.payload.hasMore;
    },
    rememberInvoice: (s, a: PayloadAction<BillingInvoice>) => {
      s.extra[a.payload.id] = a.payload;
    },
    applyBillingDelta: (s, a: PayloadAction<BillingDelta>) => {
      applyDelta(s, a.payload);
    },
    setBillingTab: (s, a: PayloadAction<BillingTab>) => {
      s.tab = a.payload;
      s.businessScreen = null;
    },
    setBillingBox: (s, a: PayloadAction<BillingBoxId>) => {
      s.box = a.payload;
    },
    openInvoice: (s, a: PayloadAction<number | null>) => {
      s.openInvoiceId = a.payload;
    },
    ...draftReducers,
  },
});

export const {
  setBillingData,
  invalidateBilling,
  setSenders,
  appendBox,
  rememberInvoice,
  applyBillingDelta,
  setBillingTab,
  setBillingBox,
  openInvoice,
  setPayAllOpen,
  setCreateStep,
  nextCreateStep,
  prevCreateStep,
  setDraftSender,
  setDraftRecipient,
  setDraftNote,
  setDraftTerms,
  addDraftPhotos,
  removeDraftPhoto,
  upsertDraftItem,
  updateDraftItem,
  removeDraftItem,
  resetDraft,
  setBusinesses,
  upsertBusiness,
  selectBusiness,
  setBusinessScreen,
  setPricePickerOpen,
  addDraftFromList,
  setCitizenLookupOpen,
  openCitizenDebts,
} = slice.actions;
export default slice.reducer;
