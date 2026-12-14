import { useMemo, useState } from "react";
import { Search, UtensilsCrossed } from "lucide-react";
import { useAppDispatch } from "@/app/hooks";
import { setBusinessScreen } from "@/store/billingSlice";
import { useLang } from "@/hooks/useLang";
import VirtualList from "@/components/VirtualList";
import BankScreen, { SUB_SCREEN_TOP } from "@/components/apps/bank/BankScreen";
import { BANK } from "@/components/apps/bank/bankIcons";
import { PillField } from "@/components/apps/bank/fields";
import { SettingsCard, SettingsRow } from "@/components/apps/bank/settingsParts";
import Segmented from "@/components/apps/billing/Segmented";
import MenuRow from "@/components/apps/billing/business/MenuRow";
import { useBusinessSave } from "@/components/apps/billing/business/useBusiness";
import type { BillingBusiness, BillingMenuItem } from "@/types/billing";

type Filter = "all" | "on" | "off";
type Row = { kind: "head" } | { kind: "item"; item: BillingMenuItem; first: boolean; last: boolean } | { kind: "empty" };

/** tgiann-food-jobs menu inside the Business tab: search, on / hidden filter, then one grouped list with typed price, slider and show / hide per item. */
export default function MenuEditor({ business }: { business: BillingBusiness }) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const save = useBusinessSave();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const menu = useMemo(() => business.menu ?? [], [business.menu]);
  const onCount = menu.filter((x) => x.active).length;

  const rows = useMemo<Row[]>(() => {
    const q = query.trim().toLowerCase();
    const items = menu.filter((x) => (filter === "all" || (filter === "on") === x.active) && (!q || x.label.toLowerCase().includes(q)));
    const list: Row[] = items.map((item, i) => ({ kind: "item", item, first: i === 0, last: i === items.length - 1 }));
    return [{ kind: "head" }, ...(list.length > 0 ? list : [{ kind: "empty" as const }])];
  }, [menu, query, filter]);

  return (
    <BankScreen title={lang("UI_BILLING_BIZ_PRICES")} onBack={() => dispatch(setBusinessScreen(null))}>
      {(onScroll) => (
        <VirtualList<Row>
          items={rows}
          getItemKey={(row) => (row.kind === "item" ? row.item.name : row.kind)}
          estimateSize={106}
          paddingStart={SUB_SCREEN_TOP}
          paddingEnd={40}
          onScroll={onScroll}
          className="absolute inset-0 px-[calc(var(--u)*12)]"
          renderItem={(row) => {
            if (row.kind === "head") {
              return (
                <div className="flex flex-col gap-[calc(var(--u)*12)] pb-[calc(var(--u)*14)]">
                  <SettingsCard>
                    <SettingsRow label={lang("UI_BILLING_BIZ_LIST_ONLY")} description={lang("UI_BILLING_BIZ_LIST_ONLY_DESC")} toggle={{ on: business.listOnly, onChange: (on) => void save(business, "listOnly", on, true) }} divider={false} />
                  </SettingsCard>
                  <p className="flex items-start gap-[calc(var(--u)*8)] px-[calc(var(--u)*4)] text-[calc(var(--u)*12)] leading-[calc(var(--u)*17)]" style={{ color: BANK.text50 }}>
                    <UtensilsCrossed className="mt-[calc(var(--u)*1)] size-[calc(var(--u)*13)] shrink-0" style={{ color: BANK.green }} strokeWidth={2} />
                    {lang("UI_BILLING_BIZ_MENU_NOTE")}
                  </p>
                  <PillField icon={Search}>
                    <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={lang("UI_BILLING_MENU_SEARCH")} className="min-w-0 flex-1 bg-transparent text-[calc(var(--u)*15)] text-white outline-none placeholder:text-[rgba(255,255,255,0.4)]" />
                  </PillField>
                  <Segmented<Filter>
                    id="billing-menu-filter"
                    value={filter}
                    onChange={setFilter}
                    options={[
                      { value: "all", label: lang("UI_BILLING_MENU_FILTER_ALL", menu.length) },
                      { value: "on", label: lang("UI_BILLING_MENU_FILTER_ON", onCount) },
                      { value: "off", label: lang("UI_BILLING_MENU_FILTER_OFF", menu.length - onCount) },
                    ]}
                  />
                </div>
              );
            }
            if (row.kind === "empty") {
              return (
                <p className="rounded-[calc(var(--u)*16)] px-[calc(var(--u)*14)] py-[calc(var(--u)*22)] text-center text-[calc(var(--u)*13)]" style={{ background: BANK.bar, color: BANK.text50 }}>
                  {lang("UI_BILLING_MENU_EMPTY")}
                </p>
              );
            }
            return <MenuRow item={row.item} first={row.first} last={row.last} onSave={(value) => void save(business, "menu", { name: row.item.name, ...value }, true)} />;
          }}
        />
      )}
    </BankScreen>
  );
}
