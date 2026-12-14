export type BillingSenderType = "player" | "job" | "ownable" | "city";
export type BillingStatus = "pending" | "unpaid" | "paid" | "declined" | "cancelled" | "disputed" | "refunded";
export type BillingTab = "summary" | "invoices" | "create" | "business";
export type BillingPeriod = "day" | "week" | "month" | "all";
export type BillingBoxId = "received" | "sent";

export interface BillingPriceItem {
  label: string;
  price: number;
  /** Item name for menu-backed lists. */
  name?: string;
  /** Image file name, prefixed with the phone's itemImageUrl. */
  image?: string;
}

export interface BillingSender {
  type: BillingSenderType;
  id: string;
  label: string;
  /** Job boss or business owner: runs the Business tab. */
  manager?: boolean;
  /** Percent of the subtotal the player earns on invoices sent in this name. */
  commission?: number;
  cancelAny?: boolean;
  viewAll?: boolean;
  /** VAT percent added on top. */
  vatRate?: number;
  color?: string | null;
  logo?: string | null;
  listOnly?: boolean;
  prices?: BillingPriceItem[];
}

export interface BillingItem {
  label: string;
  price: number;
  quantity: number;
}

export type BillingOverdueMode = "partial" | "debt" | "none";

/** One part of a split invoice. */
export interface BillingInstallment {
  seq: number;
  amount: number;
  dueAt: number;
  paidAt?: number | null;
  penalty: number;
  overdueAt?: number | null;
}

export interface BillingInvoice {
  id: number;
  ref: string;
  senderType: BillingSenderType;
  senderId: string;
  senderLabel: string;
  issuerCitizenid: string;
  issuerName: string;
  receiverCitizenid: string;
  receiverName: string;
  /** What the receiver pays: subtotal + VAT. */
  total: number;
  subtotal?: number;
  vatRate?: number;
  vat?: number;
  commission?: number;
  brandColor?: string | null;
  brandLogo?: string | null;
  status: BillingStatus;
  note?: string;
  items: BillingItem[];
  createdAt: number;
  paidAt?: number;
  /** Next due: the first unpaid installment for split invoices. */
  dueAt?: number | null;
  overdueMode?: BillingOverdueMode;
  penaltyMultiplier?: number;
  /** Added by the overdue rule. */
  penalty?: number;
  /** Collected so far (installments, partial collection). */
  paidAmount?: number;
  /** total + penalty - paidAmount. */
  amountDue?: number;
  overdueAt?: number | null;
  /** Empty for single payment invoices. */
  installments?: BillingInstallment[];
  requireSignature?: boolean;
  /** Vector strokes JSON, see SignatureData. */
  signature?: string | null;
  signedAt?: number | null;
  photos: string[];
  /** 0 when nothing was refunded. */
  refundedAmount: number;
  refundedAt?: number | null;
  /** Loaded with the invoice detail. */
  refunds?: BillingRefund[];
  dispute?: BillingDispute | null;
}

export interface BillingRefund {
  id: number;
  amount: number;
  actorName: string;
  reason?: string | null;
  createdAt: number;
}

export type BillingDisputeResolution = "rejected" | "reduced" | "cancelled";

export interface BillingDispute {
  reason: string;
  openedAt: number;
  resolution?: BillingDisputeResolution | null;
  note?: string | null;
  resolvedAt?: number | null;
  resolverName?: string | null;
}

/** Signature strokes in a 300x100 box, each a flat x,y,x,y... integer list. */
export interface SignatureData {
  v: 1;
  w: 300;
  h: 100;
  s: number[][];
}

export interface BillingSummary {
  unpaidCount: number;
  unpaidTotal: number;
  pendingCount: number;
  overdueCount?: number;
  /** Received invoices the player disputed. */
  disputedCount?: number;
}

export interface BillingBox {
  invoices: BillingInvoice[];
  hasMore: boolean;
}

export interface BillingLimits {
  maxAmount: number;
  maxItems: number;
  maxQuantity: number;
  /** Preselected due when creating, 0 = none. */
  defaultDueDays?: number;
  maxDueDays?: number;
  /** 1 = installments are off. */
  installmentsMax?: number;
  installmentMinDays?: number;
  /** Issuers may require a signature. */
  signatures?: boolean;
  /** Photos one invoice may carry. */
  maxPhotos?: number;
  /** The player's job may settle disputes. */
  disputeResolver: boolean;
  /** The player's job may look up citizens' open invoices. */
  cityOfficial: boolean;
  refunds: boolean;
  disputes: boolean;
  /** Issuers may print an invoice as an inventory item. */
  paperItem: boolean;
}

export interface BillingResult {
  ok: boolean;
  message?: string;
  error?: string;
  params?: (string | number)[];
}

/** One unpaid invoice in the "pay all" list: what paying everything takes from it now. */
export interface BillingPayAllItem {
  id: number;
  ref: string;
  senderLabel: string;
  brandColor?: string | null;
  brandLogo?: string | null;
  amount: number;
  /** Open installments the amount covers, 0 for single payment invoices. */
  parts: number;
  dueAt?: number | null;
}

export interface BillingPayAllPreview extends BillingResult {
  items?: BillingPayAllItem[];
  /** Unpaid invoices that wait for a signature and are paid one by one. */
  skipped?: BillingPayAllItem[];
  total?: number;
}

export interface BillingDataPayload extends BillingResult {
  citizenid?: string;
  senders?: BillingSender[];
  summary?: BillingSummary;
  received?: BillingBox;
  sent?: BillingBox;
  limits?: BillingLimits;
}

export interface BillingListPayload extends BillingResult {
  box?: BillingBoxId;
  invoices?: BillingInvoice[];
  hasMore?: boolean;
}

/** A money source the payer can choose: an IBAN with tgiann-bank, "bank" / "cash" without it. */
export interface BillingPayOption {
  id: string;
  kind: string;
  label?: string;
  balance?: number;
}

/** A citizen found by a city official's search. */
export interface BillingCitizen {
  id: string;
  name: string;
}

export interface BillingCitizenDebtsPayload extends BillingResult {
  summary?: BillingSummary;
  invoices?: BillingInvoice[];
}

export interface BillingNearbyPlayer {
  source: number;
  name: string;
}

/** Who the draft invoice goes to: a nearby player (server id) or a phone number. */
export interface BillingRecipient {
  kind: "source" | "number";
  value: string;
  label: string;
  /** Picked from Nearby / Contacts (shown as a chip) rather than typed. */
  picked: boolean;
}

/** Terms of the draft invoice: due, installment plan, signature, attachment. */
export interface BillingDraftTerms {
  /** 0 = no due date. */
  dueDays: number;
  /** 1 = no installments. */
  installmentCount: number;
  installmentDays: number;
  requireSignature: boolean;
  photos: string[];
}

export interface BillingDraftItem {
  key: number;
  label: string;
  price: string;
  quantity: number;
  /** Picked from the price list: label and price are locked. */
  fromList?: boolean;
  /** Image file name, prefixed with the phone's itemImageUrl. */
  image?: string;
}

export interface BillingRoleEntry {
  create?: boolean;
  cancelAny?: boolean;
  viewAll?: boolean;
  /** Overrides the business rate with commission. */
  customCommission?: boolean;
  commission?: number;
}

/** A job grade ("0", "1"...) or a business employee (citizenid) the boss sets a role for. */
export interface BillingMember {
  key: string;
  label: string;
}

export interface BillingBusiness {
  type: "job" | "ownable";
  id: string;
  label: string;
  color?: string | null;
  logo?: string | null;
  logoPending?: string | null;
  logoRejected?: boolean;
  listOnly: boolean;
  prices: BillingPriceItem[];
  /** A tgiann-food-jobs business: the price list is its menu. */
  fromMenu: boolean;
  menu?: BillingMenuItem[] | null;
  roles: Record<string, BillingRoleEntry>;
  members: BillingMember[];
  vatRate: number;
  /** Business-wide staff commission percent. */
  commission: number;
  /** Food-jobs business: the rate is the worker cut of its boss panel. */
  commissionShared: boolean;
  /** Highest commission percent bosses may set: the admin cap of the job, 100 without one. */
  commissionMax: number;
  brandApproval: boolean;
}

/** tgiann-food-jobs menu item: the price stays inside min / max, inactive items are off the menu. */
export interface BillingMenuItem {
  name: string;
  label: string;
  price: number;
  min: number;
  max: number;
  active: boolean;
}

export interface BillingStaffStat {
  citizenid: string;
  name: string;
  issued: number;
  revenue: number;
  commission: number;
}

export interface BillingStats {
  issued: number;
  paidCount: number;
  revenue: number;
  vat: number;
  commission: number;
  openCount: number;
  openTotal: number;
  staff: BillingStaffStat[];
}

export type BillingBusinessSection = "prices" | "menu" | "listOnly" | "roles" | "brand" | "commission";
export type BillingBusinessScreen = "prices" | "roles" | "brand" | "invoices";
export type BillingBusinessFilter = "all" | "open" | "paid" | "closed";
export type BillingBusinessInvoiceCounts = Record<BillingBusinessFilter, number>;

export type BillingDelta =
  | { type: "upsert"; invoice: BillingInvoice }
  | { type: "summary"; summary: BillingSummary }
  | { type: "senders"; senders: BillingSender[] }
  | { type: "business"; business: BillingBusiness }
  | { type: "limits"; patch: Partial<BillingLimits> };
