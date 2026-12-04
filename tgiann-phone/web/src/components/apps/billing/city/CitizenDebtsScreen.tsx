import { AlarmClock, CircleCheck, Clock3, MessageSquareWarning, type LucideIcon } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { openCitizenDebts, type BillingCitizenRef } from "@/store/billingSlice";
import { formatBankMoney } from "@/lib/bankFormat";
import { cn } from "@/lib/utils";
import { useLang } from "@/hooks/useLang";
import VirtualList from "@/components/VirtualList";
import BankScreen, { SUB_SCREEN_TOP } from "@/components/apps/bank/BankScreen";
import { BANK } from "@/components/apps/bank/bankIcons";
import InvoiceRow, { INVOICE_ROW_H } from "@/components/apps/billing/InvoiceRow";
import { useCitizenDebts } from "@/components/apps/billing/city/useCitizenLookup";
import type { BillingInvoice, BillingSummary } from "@/types/billing";

type Row = { kind: "head" } | { kind: "empty" } | { kind: "invoice"; invoice: BillingInvoice; first: boolean; last: boolean };

const ORANGE = "#ff9f0a";

function Line({ icon: Icon, color, text }: { icon: LucideIcon; color: string; text: string }) {
  return (
    <p className="flex items-center gap-[calc(var(--u)*6)] text-[calc(var(--u)*13)] leading-none font-medium" style={{ color }}>
      <Icon className="size-[calc(var(--u)*14)]" strokeWidth={2.2} />
      {text}
    </p>
  );
}

/** Name over the unpaid count and total, then overdue and disputed counts when there are any. */
function Head({ name, summary }: { name: string; summary: BillingSummary | null }) {
  const lang = useLang();
  const overdue = summary?.overdueCount ?? 0;
  const disputed = summary?.disputedCount ?? 0;
  return (
    <div className="flex flex-col gap-[calc(var(--u)*18)] pb-[calc(var(--u)*8)]">
      <div className="flex flex-col gap-[calc(var(--u)*10)] rounded-[calc(var(--u)*20)] p-[calc(var(--u)*18)]" style={{ background: BANK.bar }}>
        <p className="truncate text-[calc(var(--u)*22)] leading-[1.3] font-bold tracking-[-0.01em] text-white">{name}</p>
        {summary === null ? (
          <span className="h-[calc(var(--u)*13)] w-[55%] animate-pulse rounded-full bg-[rgba(255,255,255,0.1)]" />
        ) : summary.unpaidCount === 0 ? (
          <Line icon={CircleCheck} color={BANK.green} text={lang("UI_BILLING_CITY_NO_DEBTS")} />
        ) : (
          <Line icon={Clock3} color={BANK.red} text={lang("UI_BILLING_CITY_UNPAID", summary.unpaidCount, formatBankMoney(summary.unpaidTotal))} />
        )}
        {overdue > 0 && <Line icon={AlarmClock} color={BANK.red} text={lang("UI_BILLING_CITY_OVERDUE", overdue)} />}
        {disputed > 0 && <Line icon={MessageSquareWarning} color={ORANGE} text={lang("UI_BILLING_CITY_DISPUTED", disputed)} />}
      </div>
      <p className="px-[calc(var(--u)*4)] text-[calc(var(--u)*12)] leading-none font-medium tracking-[0.04em] uppercase" style={{ color: BANK.text50 }}>
        {lang("UI_BILLING_CITY_DEBTS")}
      </p>
    </div>
  );
}

function Debts({ citizen }: { citizen: BillingCitizenRef }) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const debts = useCitizenDebts(citizen.citizenid);
  const extra = useAppSelector((s) => s.billing.extra);
  const invoices = (debts?.invoices ?? []).map((invoice) => extra[invoice.id] ?? invoice);
  const rows: Row[] = [{ kind: "head" }];
  if (debts && invoices.length === 0) rows.push({ kind: "empty" });
  invoices.forEach((invoice, i) => rows.push({ kind: "invoice", invoice, first: i === 0, last: i === invoices.length - 1 }));

  return (
    <BankScreen title={lang("UI_BILLING_CITY_DEBTS")} onBack={() => dispatch(openCitizenDebts(null))}>
      {(onScroll) => (
        <VirtualList<Row>
          items={rows}
          getItemKey={(row) => (row.kind === "invoice" ? row.invoice.id : row.kind)}
          estimateSize={INVOICE_ROW_H}
          paddingStart={SUB_SCREEN_TOP}
          paddingEnd={40}
          onScroll={onScroll}
          className="absolute inset-0 px-[calc(var(--u)*12)]"
          renderItem={(row) => {
            if (row.kind === "head") return <Head name={citizen.name} summary={debts?.summary ?? null} />;
            if (row.kind === "empty") {
              return (
                <p className="pt-[calc(var(--u)*30)] text-center text-[calc(var(--u)*14)]" style={{ color: BANK.text50 }}>
                  {lang("UI_BILLING_CITY_NO_DEBTS")}
                </p>
              );
            }
            return (
              <div className={cn("px-[calc(var(--u)*12)]", row.first && "rounded-t-[calc(var(--u)*14)]", row.last && "rounded-b-[calc(var(--u)*14)]")} style={{ background: BANK.bar }}>
                <InvoiceRow invoice={row.invoice} outgoing={false} remember divider={!row.last} />
              </div>
            );
          }}
        />
      )}
    </BankScreen>
  );
}

/** City officials: one citizen's open invoices (pending, unpaid, disputed); rows open the invoice detail. */
export default function CitizenDebtsScreen() {
  const citizen = useAppSelector((s) => s.billing.citizenDebts);
  if (!citizen) return null;
  return <Debts key={citizen.citizenid} citizen={citizen} />;
}
