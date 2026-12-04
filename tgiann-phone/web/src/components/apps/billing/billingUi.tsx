import { cn } from "@/lib/utils";
import RemoteImage from "@/components/RemoteImage";
import { useLang } from "@/hooks/useLang";
import { BANK } from "@/components/apps/bank/bankIcons";
import { invoiceState, SENDER_ICON } from "@/components/apps/billing/billingUtils";
import type { BillingInvoice, BillingSenderType } from "@/types/billing";

/** Small tinted status pill. */
export function StatusBadge({ invoice, className }: { invoice: Pick<BillingInvoice, "status" | "dueAt" | "installments">; className?: string }) {
  const lang = useLang();
  const meta = invoiceState(invoice);
  return (
    <span className={cn("inline-flex h-[calc(var(--u)*20)] items-center gap-[calc(var(--u)*4)] rounded-full px-[calc(var(--u)*8)] text-[calc(var(--u)*11)] leading-none font-semibold whitespace-nowrap", className)} style={{ color: meta.color, background: `${meta.color === BANK.text50 ? "#ffffff" : meta.color}1f` }}>
      <meta.icon className="size-[calc(var(--u)*11)]" strokeWidth={2.4} />
      {lang(meta.langKey, ...meta.args)}
    </span>
  );
}

/** Round glyph for who an invoice is from (person or business), tinted by status. */
export function SenderGlyph({ type, invoice, size = 38 }: { type: BillingSenderType; invoice: Pick<BillingInvoice, "status" | "dueAt" | "installments">; size?: number }) {
  const Icon = SENDER_ICON[type];
  const color = invoiceState(invoice).color;
  return (
    <span className="flex shrink-0 items-center justify-center rounded-full" style={{ width: `calc(var(--u) * ${size})`, height: `calc(var(--u) * ${size})`, background: `${color === BANK.text50 ? "#ffffff" : color}1a`, color: color === BANK.text50 ? "#ffffff" : color }}>
      <Icon style={{ width: `calc(var(--u) * ${size * 0.45})`, height: `calc(var(--u) * ${size * 0.45})` }} strokeWidth={2.1} />
    </span>
  );
}

/** Business mark: the approved logo, or the first letter of the name on the brand color. */
export function BrandMark({ label, color, logo, size = 44 }: { label: string; color?: string | null; logo?: string | null; size?: number }) {
  const tint = color ?? BANK.green;
  const box = { width: `calc(var(--u) * ${size})`, height: `calc(var(--u) * ${size})` };
  const initial = (
    <span className="flex size-full items-center justify-center rounded-full font-bold" style={{ background: `${tint}26`, color: tint, fontSize: `calc(var(--u) * ${size * 0.42})` }}>
      {label.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
  return (
    <span className="flex shrink-0 overflow-hidden rounded-full" style={box}>
      {logo ? <RemoteImage src={logo} alt="" fallback={initial} className="size-full object-cover" /> : initial}
    </span>
  );
}
