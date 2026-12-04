import { useState } from "react";
import { ChevronRight, Search, UserRound, UserRoundX } from "lucide-react";
import { useAppDispatch } from "@/app/hooks";
import { openCitizenDebts, setCitizenLookupOpen } from "@/store/billingSlice";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import VirtualList from "@/components/VirtualList";
import BankScreen, { SUB_SCREEN_TOP } from "@/components/apps/bank/BankScreen";
import { BANK, BANK_EMPTY } from "@/components/apps/bank/bankIcons";
import { PillField } from "@/components/apps/bank/fields";
import { useCitizenSearch } from "@/components/apps/billing/city/useCitizenLookup";
import type { BillingCitizen } from "@/types/billing";
import EmptyState from "@/components/common/EmptyState";

const TOOLBAR_H = 42 + 12;
const ROW_H = 60;

/** City officials: search any citizen by name or id, tap one to see their open invoices. */
export default function CitizenLookupScreen() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const [search, setSearch] = useState("");
  const { query, citizens, dim } = useCitizenSearch(search);
  const EmptyIcon = query ? UserRoundX : Search;

  return (
    <BankScreen edgeHeight={SUB_SCREEN_TOP + TOOLBAR_H + 20} title={lang("UI_BILLING_CITY_LOOKUP")} onBack={() => dispatch(setCitizenLookupOpen(false))}>
      {(onScroll) => (
        <div className="absolute inset-0">
          <div className="absolute inset-x-[calc(var(--u)*12)] z-20" style={{ top: `calc(var(--u) * ${SUB_SCREEN_TOP})` }}>
            <PillField icon={Search} className="bg-[#171717]">
              <input autoFocus value={search} onChange={(e) => setSearch(e.target.value)} placeholder={lang("UI_BILLING_CITY_SEARCH")} spellCheck={false} className="min-w-0 flex-1 bg-transparent text-[calc(var(--u)*15)] text-white outline-none placeholder:text-[rgba(255,255,255,0.4)]" />
            </PillField>
          </div>
          <VirtualList<BillingCitizen>
            items={citizens}
            getItemKey={(citizen) => citizen.id}
            estimateSize={ROW_H}
            paddingStart={SUB_SCREEN_TOP + TOOLBAR_H}
            paddingEnd={40}
            onScroll={onScroll}
            className={cn("absolute inset-0 px-[calc(var(--u)*12)] transition-opacity duration-300", dim && "opacity-55")}
            empty={
              <EmptyState icon={EmptyIcon} theme={BANK_EMPTY} size="md" desc={lang(query ? "UI_BILLING_CITY_RESULTS_EMPTY" : "UI_BILLING_CITY_SEARCH_HINT")} style={{ paddingTop: `calc(var(--u) * ${SUB_SCREEN_TOP + TOOLBAR_H + 50})` }} />
            }
            renderItem={(citizen, index) => (
              <button
                type="button"
                onClick={() => dispatch(openCitizenDebts({ citizenid: citizen.id, name: citizen.name }))}
                className="relative flex w-full cursor-pointer items-center gap-[calc(var(--u)*12)] text-left transition-[opacity,transform,translate,scale,rotate] duration-150 hover:opacity-85 active:scale-[0.985] active:opacity-80"
                style={{ height: `calc(var(--u) * ${ROW_H})` }}
              >
                <span className="flex size-[calc(var(--u)*38)] shrink-0 items-center justify-center rounded-full" style={{ background: BANK.grey, color: BANK.text70 }}>
                  <UserRound className="size-[calc(var(--u)*18)]" strokeWidth={2} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*5)]">
                  <span className="truncate text-[calc(var(--u)*15)] leading-[1.3] font-semibold text-white">{citizen.name}</span>
                  <span className="truncate text-[calc(var(--u)*13)] leading-[1.3] tabular-nums" style={{ color: BANK.text50 }}>
                    {citizen.id}
                  </span>
                </span>
                <ChevronRight className="size-[calc(var(--u)*18)] shrink-0" style={{ color: BANK.text50 }} strokeWidth={2.2} />
                {index < citizens.length - 1 && <span className="pointer-events-none absolute right-0 bottom-0 left-[calc(var(--u)*50)] h-px" style={{ background: BANK.line }} />}
              </button>
            )}
          />
        </div>
      )}
    </BankScreen>
  );
}
