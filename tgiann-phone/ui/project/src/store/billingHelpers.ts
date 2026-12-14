import type { BillingBoxId, BillingBusiness, BillingDataPayload, BillingDelta, BillingInvoice, BillingSender } from "@/types/billing";
import { DEFAULT_LIMITS, draftFresh, senderKey, type BillingState } from "@/store/billingTypes";

/** Lua sends an empty table as an array. */
export const normalizeBusiness = (business: BillingBusiness): BillingBusiness => ({
  ...business,
  roles: Array.isArray(business.roles) ? {} : business.roles,
  prices: business.prices ?? [],
  members: business.members ?? [],
  menu: Array.isArray(business.menu) ? business.menu : null,
});

const upsertInto = (list: BillingInvoice[], invoice: BillingInvoice) => {
  const index = list.findIndex((x) => x.id === invoice.id);
  if (index >= 0) list[index] = invoice;
  else list.unshift(invoice);
};

export const putBusiness = (s: BillingState, raw: BillingBusiness) => {
  const business = normalizeBusiness(raw);
  const list = s.businesses ?? [];
  const index = list.findIndex((x) => senderKey(x) === senderKey(business));
  if (index >= 0) list[index] = business;
  else list.push(business);
  s.businesses = list;
};

/** Invoices someone else received whose change can add to or remove from the dispute list. */
const touchesDisputes = (s: BillingState, invoice: BillingInvoice) => invoice.receiverCitizenid !== s.citizenid && (invoice.status === "disputed" || invoice.status === "unpaid" || invoice.status === "cancelled" || !!invoice.dispute);

export const assignSenders = (s: BillingState, senders: BillingSender[]) => {
  s.senders = senders;
  if (!s.senders.some((x) => senderKey(x) === s.draft.senderKey)) s.draft.senderKey = s.senders[0] ? senderKey(s.senders[0]) : null;
};

export const applyBillingData = (s: BillingState, d: BillingDataPayload) => {
  s.loaded = true;
  s.citizenid = d.citizenid ?? null;
  s.senders = d.senders ?? [];
  if (d.summary) s.summary = d.summary;
  if (d.received) s.boxes.received = d.received;
  if (d.sent) s.boxes.sent = d.sent;
  if (d.limits) s.limits = { ...DEFAULT_LIMITS, ...d.limits };
  if (draftFresh(s.draft)) s.draft.terms.dueDays = s.limits.defaultDueDays ?? 0;
  if (!s.draft.senderKey || !s.senders.some((x) => senderKey(x) === s.draft.senderKey)) s.draft.senderKey = s.senders[0] ? senderKey(s.senders[0]) : null;
};

export const applyDelta = (s: BillingState, d: BillingDelta) => {
  if (d.type === "summary") {
    s.summary = d.summary;
    return;
  }
  if (d.type === "senders") {
    assignSenders(s, d.senders);
    return;
  }
  if (d.type === "business") {
    if (s.businesses) putBusiness(s, d.business);
    return;
  }
  if (d.type === "limits") {
    Object.assign(s.limits, d.patch);
    if (!s.limits.cityOfficial) {
      s.citizenLookupOpen = false;
      s.citizenDebts = null;
    }
    return;
  }
  // Received or issued by one of the player's senders lands in a box; anything else (resolver view) only refreshes the open detail
  const mine = d.invoice.receiverCitizenid === s.citizenid;
  const sent = d.invoice.issuerCitizenid === s.citizenid || s.senders.some((x) => x.type === d.invoice.senderType && x.id === d.invoice.senderId);
  if (mine || sent) {
    const box: BillingBoxId = mine ? "received" : "sent";
    upsertInto(s.boxes[box].invoices, d.invoice);
  }
  if (s.extra[d.invoice.id]) s.extra[d.invoice.id] = d.invoice;
  if (touchesDisputes(s, d.invoice)) s.disputesVersion += 1;
};
