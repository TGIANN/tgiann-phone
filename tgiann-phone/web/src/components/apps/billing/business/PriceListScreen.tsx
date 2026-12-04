import { useState } from "react";
import { DollarSign, Plus, Tag, X } from "lucide-react";
import { useAppDispatch } from "@/app/hooks";
import { setBusinessScreen } from "@/store/billingSlice";
import { useLang } from "@/hooks/useLang";
import { parseAmount } from "@/lib/bankFormat";
import VirtualList from "@/components/VirtualList";
import BankScreen, { SUB_SCREEN_TOP } from "@/components/apps/bank/BankScreen";
import { BANK } from "@/components/apps/bank/bankIcons";
import { GreenButton, PillField } from "@/components/apps/bank/fields";
import { SettingsCard, SettingsRow } from "@/components/apps/bank/settingsParts";
import MenuEditor from "@/components/apps/billing/business/MenuEditor";
import { useBusinessSave, useSelectedBusiness } from "@/components/apps/billing/business/useBusiness";
import type { BillingBusiness } from "@/types/billing";

interface Line {
  key: number;
  label: string;
  price: string;
}

type Row = { kind: "head" } | { kind: "line"; line: Line } | { kind: "foot" };

const inputClass = "min-w-0 flex-1 bg-transparent text-[calc(var(--u)*15)] text-white outline-none placeholder:text-[rgba(255,255,255,0.4)]";
const MAX_ITEMS = 60;

const toLines = (business: BillingBusiness): Line[] => business.prices.map((p, i) => ({ key: i + 1, label: p.label, price: String(p.price) }));

/** Price list editor: "only from list" lock on top, one card per item, save at the bottom. */
function Editor({ business }: { business: BillingBusiness }) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const save = useBusinessSave();
  const [lines, setLines] = useState<Line[]>(() => toLines(business));
  const [busy, setBusy] = useState(false);
  const valid = lines.every((l) => l.label.trim() !== "" && parseAmount(l.price) > 0);

  const patch = (key: number, value: Partial<Line>) => setLines((list) => list.map((l) => (l.key === key ? { ...l, ...value } : l)));
  const add = () => setLines((list) => (list.length >= MAX_ITEMS ? list : [...list, { key: Math.max(0, ...list.map((l) => l.key)) + 1, label: "", price: "" }]));
  const submit = async () => {
    if (busy || !valid) return;
    setBusy(true);
    try {
      await save(business, "prices", lines.map((l) => ({ label: l.label.trim(), price: parseAmount(l.price) })));
    } finally {
      setBusy(false);
    }
  };

  const rows: Row[] = [{ kind: "head" }, ...lines.map((line) => ({ kind: "line" as const, line })), { kind: "foot" }];

  return (
    <BankScreen title={lang("UI_BILLING_BIZ_PRICES")} onBack={() => dispatch(setBusinessScreen(null))}>
      {(onScroll) => (
        <VirtualList<Row>
          items={rows}
          getItemKey={(row) => (row.kind === "line" ? row.line.key : row.kind)}
          estimateSize={110}
          paddingStart={SUB_SCREEN_TOP}
          paddingEnd={40}
          onScroll={onScroll}
          className="absolute inset-0 px-[calc(var(--u)*12)]"
          renderItem={(row) => {
            if (row.kind === "head") {
              return (
                <div className="flex flex-col gap-[calc(var(--u)*10)] pb-[calc(var(--u)*12)]">
                  <SettingsCard>
                    <SettingsRow label={lang("UI_BILLING_BIZ_LIST_ONLY")} description={lang("UI_BILLING_BIZ_LIST_ONLY_DESC")} toggle={{ on: business.listOnly, onChange: (on) => void save(business, "listOnly", on, true) }} divider={false} />
                  </SettingsCard>
                </div>
              );
            }
            if (row.kind === "foot") {
              return (
                <div className="flex flex-col gap-[calc(var(--u)*12)] pt-[calc(var(--u)*2)]">
                  {lines.length < MAX_ITEMS && (
                    <button type="button" onClick={add} className="flex h-[calc(var(--u)*40)] cursor-pointer items-center justify-center gap-[calc(var(--u)*6)] rounded-full border border-dashed text-[calc(var(--u)*14)] leading-none font-medium transition-[background-color,transform,translate,scale,rotate] duration-150 hover:bg-[rgba(255,255,255,0.03)] active:scale-97" style={{ borderColor: BANK.line, color: BANK.green }}>
                      <Plus className="size-[calc(var(--u)*15)]" strokeWidth={2.4} />
                      {lang("UI_BILLING_ADD_ITEM")}
                    </button>
                  )}
                  <GreenButton label={lang("UI_BILLING_BIZ_SAVE")} disabled={busy || !valid} onPress={() => void submit()} />
                </div>
              );
            }
            const { line } = row;
            return (
              <div className="pb-[calc(var(--u)*8)]">
                <div className="flex flex-col gap-[calc(var(--u)*8)] rounded-[calc(var(--u)*16)] p-[calc(var(--u)*10)]" style={{ background: BANK.bar }}>
                  <div className="flex items-center gap-[calc(var(--u)*8)]">
                    <PillField icon={Tag} className="flex-1" invalid={line.label.trim() === ""}>
                      <input value={line.label} maxLength={40} onChange={(e) => patch(line.key, { label: e.target.value })} placeholder={lang("UI_BILLING_ITEM_PLACEHOLDER")} className={inputClass} />
                    </PillField>
                    <button type="button" onClick={() => setLines((list) => list.filter((l) => l.key !== line.key))} className="flex size-[calc(var(--u)*32)] shrink-0 cursor-pointer items-center justify-center rounded-full bg-[rgba(229,35,35,0.15)] transition-transform duration-150 active:scale-90" style={{ color: BANK.red }}>
                      <X className="size-[calc(var(--u)*14)]" strokeWidth={2.6} />
                    </button>
                  </div>
                  <PillField icon={DollarSign} invalid={parseAmount(line.price) <= 0}>
                    <input inputMode="numeric" value={line.price} onChange={(e) => patch(line.key, { price: e.target.value.replace(/\D/g, "").slice(0, 9) })} placeholder={lang("UI_BILLING_PRICE_PLACEHOLDER")} className={`${inputClass} tabular-nums`} />
                  </PillField>
                </div>
              </div>
            );
          }}
        />
      )}
    </BankScreen>
  );
}

export default function PriceListScreen() {
  const business = useSelectedBusiness();
  if (!business) return null;
  if (business.fromMenu && business.menu) return <MenuEditor business={business} />;
  return <Editor key={`${business.type}:${business.id}`} business={business} />;
}
