import { fetchNui } from "@/lib/nui";
import { MOCK_BILLING_BUSINESSES, MOCK_BILLING_DATA, MOCK_BILLING_NEARBY, MOCK_BILLING_PAY_OPTIONS, mockBillingResult, mockBillingStatsFor, mockBusinessInvoices, MOCK_BILLING_DISPUTES, MOCK_BILLING_CITIZENS, mockCitizenDebts } from "@/dev/mockNui";
import type {
  BillingBoxId,
  BillingBusiness,
  BillingBusinessFilter,
  BillingBusinessInvoiceCounts,
  BillingBusinessSection,
  BillingCitizen,
  BillingCitizenDebtsPayload,
  BillingDataPayload,
  BillingDispute,
  BillingInvoice,
  BillingListPayload,
  BillingNearbyPlayer,
  BillingPayAllPreview,
  BillingPayOption,
  BillingPeriod,
  BillingResult,
  BillingSender,
  BillingSenderType,
  BillingStats,
} from "@/types/billing";

const ok = (message: string) => ({ mockData: mockBillingResult(message), mockDelay: 300 });
const okWith = (message: string, params: (string | number)[]) => {
  const result = mockBillingResult(message);
  return { mockData: result && { ...result, params }, mockDelay: 300 };
};

export type BillingResolution = NonNullable<BillingDispute["resolution"]>;

function mockPayAll(): BillingPayAllPreview | undefined {
  if (!MOCK_BILLING_DATA) return undefined;
  const unpaid = (MOCK_BILLING_DATA.received?.invoices ?? []).filter((x) => x.status === "unpaid");
  const row = (x: BillingInvoice) => {
    const open = (x.installments ?? []).filter((p) => !p.paidAt);
    const amount = open.length ? open.reduce((sum, p) => sum + p.amount + p.penalty, 0) : (x.amountDue ?? x.total);
    return { id: x.id, ref: x.ref, senderLabel: x.senderLabel, brandColor: x.brandColor, brandLogo: x.brandLogo, amount, parts: open.length, dueAt: x.dueAt };
  };
  const signature = (x: BillingInvoice) => x.requireSignature && !x.signature && !x.signedAt;
  const items = unpaid.filter((x) => !signature(x)).map(row);
  return { ok: true, items, skipped: unpaid.filter(signature).map(row), total: items.reduce((sum, x) => sum + x.amount, 0) };
}

export interface BillingCreateBody {
  sender: { type: BillingSenderType; id: string };
  target: { kind: "source" | "number"; value: string };
  items: { label: string; price: number; quantity: number }[];
  note?: string;
  /** 0 or omitted = no due date. */
  dueDays?: number;
  installments?: { count: number; days: number };
  requireSignature?: boolean;
  photos?: string[];
}

export const billingApi = {
  data: () => fetchNui<BillingDataPayload>("billingData", {}, { mockData: MOCK_BILLING_DATA, mockDelay: 300 }),
  list: (box: BillingBoxId, offset: number) => fetchNui<BillingListPayload>("billingList", { box, offset }, { mockData: { ok: true, box, invoices: [], hasMore: false }, mockDelay: 300 }),
  invoice: (id: number) => fetchNui<BillingResult & { invoice?: BillingInvoice }>("billingInvoice", { id }, { mockData: { ok: false }, mockDelay: 200 }),
  senders: () => fetchNui<BillingResult & { senders?: BillingSender[] }>("billingSenders", {}, { mockData: { ok: true, senders: MOCK_BILLING_DATA?.senders }, mockDelay: 200 }),
  nearby: () => fetchNui<BillingResult & { players?: BillingNearbyPlayer[] }>("billingNearby", {}, { mockData: { ok: true, players: MOCK_BILLING_NEARBY }, mockDelay: 300 }),
  payOptions: () => fetchNui<BillingResult & { options?: BillingPayOption[]; bank?: boolean }>("billingPayOptions", {}, { mockData: { ok: true, options: MOCK_BILLING_PAY_OPTIONS, bank: true }, mockDelay: 250 }),
  create: (body: BillingCreateBody) => fetchNui<BillingResult>("billingCreate", body, ok("UI_BILLING_MSG_SENT")),
  /** `signature` is the signature strokes JSON (SignatureData), required by the server when the invoice asks for one. */
  respond: (id: number, accept: boolean, signature?: string) => fetchNui<BillingResult>("billingRespond", { id, accept, signature }, ok(accept ? "UI_BILLING_MSG_ACCEPTED" : "UI_BILLING_MSG_DECLINED")),
  /** Pays the next open installment (or the whole invoice); `signature` as in respond. */
  pay: (id: number, option: string, signature?: string) => fetchNui<BillingResult>("billingPay", { id, option, signature }, ok("UI_BILLING_MSG_PAID")),
  /** Unpaid invoices "pay all" covers (open installments included) and the ones that need a signature first. */
  payAllPreview: () => fetchNui<BillingPayAllPreview>("billingPayAllPreview", {}, { mockData: mockPayAll(), mockDelay: 300 }),
  /** Pays the previewed invoices from one money option. */
  payAll: (ids: number[], option: string) => fetchNui<BillingResult>("billingPayAll", { ids, option }, okWith("UI_BILLING_MSG_PAID_ALL", [String(ids.length), mockPayAll()?.total ?? 0])),
  cancel: (id: number) => fetchNui<BillingResult>("billingCancel", { id }, ok("UI_BILLING_MSG_CANCELLED")),
  print: (id: number) => fetchNui<BillingResult>("billingPrint", { id }, okWith("UI_BILLING_MSG_PRINTED", ["INV-0001"])),
  refund: (id: number, amount: number, reason?: string) => fetchNui<BillingResult>("billingRefund", { id, amount, reason: reason || undefined }, okWith("UI_BILLING_MSG_REFUNDED", [amount])),
  dispute: (id: number, reason: string) => fetchNui<BillingResult>("billingDispute", { id, reason }, ok("UI_BILLING_MSG_DISPUTED")),
  /** `newTotal` only for "reduced". */
  resolve: (id: number, resolution: BillingResolution, note?: string, newTotal?: number) => fetchNui<BillingResult>("billingResolve", { id, resolution, note: note || undefined, newTotal }, ok("UI_BILLING_MSG_RESOLVED")),
  /** Open disputes the viewer may settle (resolver jobs). */
  disputes: () => fetchNui<BillingResult & { invoices?: BillingInvoice[] }>("billingDisputes", {}, { mockData: { ok: true, invoices: MOCK_BILLING_DISPUTES ?? [] }, mockDelay: 300 }),
  /** City officials: citizens matching a name or id. */
  citizens: (query: string) =>
    fetchNui<BillingResult & { citizens?: BillingCitizen[] }>("billingCitizens", { query }, { mockData: { ok: true, citizens: (MOCK_BILLING_CITIZENS ?? []).filter((c) => c.name.toLowerCase().includes(query.toLowerCase())) }, mockDelay: 300 }),
  /** City officials: a citizen's open invoices; the server grants view on each so the detail opens. */
  citizenDebts: (citizenid: string) => fetchNui<BillingCitizenDebtsPayload>("billingCitizenDebts", { citizenid }, { mockData: mockCitizenDebts(citizenid), mockDelay: 350 }),
  business: () => fetchNui<BillingResult & { businesses?: BillingBusiness[] }>("billingBusiness", {}, { mockData: { ok: true, businesses: MOCK_BILLING_BUSINESSES }, mockDelay: 300 }),
  businessStats: (type: string, id: string, period: BillingPeriod) => fetchNui<BillingResult & { stats?: BillingStats }>("billingBusinessStats", { type, id, period }, { mockData: { ok: true, stats: mockBillingStatsFor(period) }, mockDelay: 500 }),
  businessInvoices: (type: string, id: string, filter: BillingBusinessFilter, query: string, offset: number) =>
    fetchNui<BillingResult & { invoices?: BillingInvoice[]; hasMore?: boolean; counts?: BillingBusinessInvoiceCounts }>(
      "billingBusinessInvoices",
      { type, id, filter, query, offset },
      { mockData: mockBusinessInvoices(filter, query), mockDelay: 350 }
    ),
  businessSave: (type: string, id: string, section: BillingBusinessSection, value: unknown) => fetchNui<BillingResult & { business?: BillingBusiness }>("billingBusinessSave", { type, id, section, value }, ok("UI_BILLING_MSG_SAVED")),
};
