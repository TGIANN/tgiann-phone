import type {
  BillingBoxId,
  BillingBusiness,
  BillingBusinessScreen,
  BillingDraftItem,
  BillingDraftTerms,
  BillingInvoice,
  BillingLimits,
  BillingRecipient,
  BillingSender,
  BillingSummary,
  BillingTab,
} from "@/types/billing";

export interface BillingDraft {
  senderKey: string | null;
  recipient: BillingRecipient | null;
  items: BillingDraftItem[];
  note: string;
  terms: BillingDraftTerms;
}

export type CreateStep = 0 | 1 | 2 | 3;

export interface BillingCitizenRef {
  citizenid: string;
  name: string;
}

export interface BillingState {
  loaded: boolean;
  citizenid: string | null;
  senders: BillingSender[];
  summary: BillingSummary;
  boxes: Record<BillingBoxId, { invoices: BillingInvoice[]; hasMore: boolean }>;
  /** Invoices opened from a notification that are not in a loaded page yet. */
  extra: Record<number, BillingInvoice>;
  limits: BillingLimits;
  tab: BillingTab;
  box: BillingBoxId;
  openInvoiceId: number | null;
  draft: BillingDraft;
  /** Wizard step of the New tab. */
  createStep: CreateStep;
  /** Slide direction of the last step change. */
  createDirection: 1 | -1;
  /** Businesses the player manages, loaded when the Business tab first opens. */
  businesses: BillingBusiness[] | null;
  businessKey: string | null;
  businessScreen: BillingBusinessScreen | null;
  pricePickerOpen: boolean;
  /** Bumped by deltas that may change the resolver's open dispute list. */
  disputesVersion: number;
  /** City officials: citizen search screen. */
  citizenLookupOpen: boolean;
  /** City officials: the citizen whose open invoices are shown. */
  citizenDebts: BillingCitizenRef | null;
  /** "Pay all" screen of the summary. */
  payAllOpen: boolean;
}

export const nextKey = (items: BillingDraftItem[]) => Math.max(0, ...items.map((x) => x.key)) + 1;

const emptyTerms = (dueDays = 0): BillingDraftTerms => ({ dueDays, installmentCount: 1, installmentDays: 7, requireSignature: false, photos: [] });
export const emptyDraft = (dueDays = 0): BillingDraft => ({ senderKey: null, recipient: null, items: [], note: "", terms: emptyTerms(dueDays) });
export const LAST_STEP = 3;
export const DEFAULT_LIMITS: BillingLimits = {
  maxAmount: 1000000,
  maxItems: 20,
  maxQuantity: 99,
  defaultDueDays: 0,
  maxDueDays: 30,
  installmentsMax: 1,
  installmentMinDays: 1,
  signatures: false,
  maxPhotos: 5,
  disputeResolver: false,
  cityOfficial: false,
  refunds: false,
  disputes: false,
  paperItem: false,
};

/** Nothing typed or picked yet. */
export const draftFresh = (draft: BillingDraft) => draft.recipient === null && draft.items.every((x) => !x.fromList && x.label.trim() === "" && x.price === "" && x.quantity === 1);

export const senderKey = (sender: Pick<BillingSender, "type" | "id">) => `${sender.type}:${sender.id}`;

export const initialState: BillingState = {
  loaded: false,
  citizenid: null,
  senders: [],
  summary: { unpaidCount: 0, unpaidTotal: 0, pendingCount: 0 },
  boxes: { received: { invoices: [], hasMore: false }, sent: { invoices: [], hasMore: false } },
  extra: {},
  limits: DEFAULT_LIMITS,
  tab: "summary",
  box: "received",
  openInvoiceId: null,
  draft: emptyDraft(),
  createStep: 0,
  createDirection: 1,
  businesses: null,
  businessKey: null,
  businessScreen: null,
  pricePickerOpen: false,
  disputesVersion: 0,
  citizenLookupOpen: false,
  citizenDebts: null,
  payAllOpen: false,
};
