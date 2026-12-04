import { useMemo, useState } from "react";
import { ListOrdered, Search, Tag } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { addDraftFromList, setPricePickerOpen } from "@/store/billingSlice";
import { useLang } from "@/hooks/useLang";
import { formatBankMoney } from "@/lib/bankFormat";
import VirtualList from "@/components/VirtualList";
import RemoteImage from "@/components/RemoteImage";
import BankScreen, { SUB_SCREEN_TOP } from "@/components/apps/bank/BankScreen";
import { BANK, BANK_EMPTY } from "@/components/apps/bank/bankIcons";
import { PillField } from "@/components/apps/bank/fields";
import { useDraftSender } from "@/components/apps/billing/useBilling";
import type { BillingPriceItem } from "@/types/billing";
import EmptyState from "@/components/common/EmptyState";

const ROW_H = 60;
const SEARCH_H = 56;

/** Price list of the selected sender with a search field; a tap adds the item to the draft. */
export default function PricePickerScreen() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const sender = useDraftSender();
  const imageUrl = useAppSelector((s) => s.phone.itemImageUrl);
  const [query, setQuery] = useState("");
  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = sender?.prices ?? [];
    return q ? list.filter((x) => x.label.toLowerCase().includes(q)) : list;
  }, [sender, query]);

  return (
    <BankScreen edgeHeight={SUB_SCREEN_TOP + SEARCH_H + 20} title={lang("UI_BILLING_FROM_LIST")} onBack={() => dispatch(setPricePickerOpen(false))}>
      {(onScroll) => (
        <div className="absolute inset-0">
          <div className="absolute inset-x-[calc(var(--u)*12)] z-20" style={{ top: `calc(var(--u) * ${SUB_SCREEN_TOP})` }}>
            <PillField icon={Search} className="bg-[#171717]">
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={lang("UI_BILLING_SEARCH_ITEMS")} className="min-w-0 flex-1 bg-transparent text-[calc(var(--u)*15)] text-white outline-none placeholder:text-[rgba(255,255,255,0.4)]" />
            </PillField>
          </div>
          <VirtualList<BillingPriceItem>
            items={items}
            getItemKey={(item, i) => `${item.label}:${item.price}:${i}`}
            estimateSize={ROW_H}
            paddingStart={SUB_SCREEN_TOP + SEARCH_H}
            paddingEnd={40}
            onScroll={onScroll}
            className="absolute inset-0 px-[calc(var(--u)*12)]"
            empty={
              <EmptyState icon={ListOrdered} theme={BANK_EMPTY} size="md" desc={lang("UI_BILLING_LIST_EMPTY")} style={{ paddingTop: `calc(var(--u) * ${SUB_SCREEN_TOP + SEARCH_H + 60})` }} />
            }
            renderItem={(item, index) => (
              <button type="button" onClick={() => dispatch(addDraftFromList(item))} className="relative flex w-full cursor-pointer items-center gap-[calc(var(--u)*12)] text-left transition-[opacity,transform,translate,scale,rotate] duration-150 active:scale-[0.985] active:opacity-80" style={{ height: `calc(var(--u) * ${ROW_H})` }}>
                <span className="flex size-[calc(var(--u)*44)] shrink-0 items-center justify-center overflow-hidden rounded-[calc(var(--u)*10)]" style={{ background: BANK.bar }}>
                  <RemoteImage src={imageUrl && item.image ? `${imageUrl}${item.image}` : null} alt="" className="size-[82%] object-contain" fallback={<Tag className="size-[calc(var(--u)*18)]" style={{ color: BANK.text50 }} strokeWidth={2} />} />
                </span>
                <span className="min-w-0 flex-1 truncate text-[calc(var(--u)*15)] leading-[1.3] font-medium text-white">{item.label}</span>
                <span className="text-[calc(var(--u)*15)] leading-none font-semibold tabular-nums" style={{ color: BANK.green }}>
                  {formatBankMoney(item.price)}
                </span>
                {index < items.length - 1 && <span className="pointer-events-none absolute right-0 bottom-0 left-[calc(var(--u)*56)] h-px" style={{ background: BANK.line }} />}
              </button>
            )}
          />
        </div>
      )}
    </BankScreen>
  );
}
