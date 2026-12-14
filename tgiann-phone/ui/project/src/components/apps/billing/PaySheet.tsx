import { useEffect, useState } from "react";
import { Banknote, ChevronRight, Landmark, WalletCards } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { formatBankMoney } from "@/lib/bankFormat";
import Sheet, { SHEET_TITLE_H } from "@/components/Sheet";
import { BANK } from "@/components/apps/bank/bankIcons";
import { KIND_LANG } from "@/components/apps/billing/billingUtils";
import { billingApi } from "@/components/apps/billing/billingApi";
import type { BillingPayOption } from "@/types/billing";

const ROW_H = 60;

/** Bottom sheet listing where the money can come from; a tap pays right away. */
export default function PaySheet({ open, total, label, busy, onClose, onPick }: { open: boolean; total: number; label?: string; busy: boolean; onClose: () => void; onPick: (option: BillingPayOption) => void }) {
  const lang = useLang();
  const [options, setOptions] = useState<BillingPayOption[] | null>(null);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    billingApi
      .payOptions()
      .then((res) => {
        if (alive) setOptions(res?.ok && res.options ? res.options : []);
      })
      .catch(() => alive && setOptions([]));
    return () => {
      alive = false;
    };
  }, [open]);

  return (
    <Sheet open={open} onClose={onClose} title={lang("UI_BILLING_PAY_TITLE")} theme="billing">
      {/* The title row floats over the card: the body starts under it and clears the home indicator */}
      <div className="flex flex-col px-[calc(var(--u)*16)] pb-[calc(var(--u)*40)]" style={{ paddingTop: `calc(var(--u) * ${SHEET_TITLE_H})` }}>
        <p className="pb-[calc(var(--u)*10)] text-[calc(var(--u)*13)] leading-none" style={{ color: BANK.text50 }}>
          {label ?? lang("UI_BILLING_AMOUNT_DUE")} <span className="font-semibold text-white tabular-nums">{formatBankMoney(total)}</span>
        </p>
        {options === null && <p className="py-[calc(var(--u)*20)] text-center text-[calc(var(--u)*14)]" style={{ color: BANK.text50 }}>{lang("UI_BILLING_LOADING")}</p>}
        {options?.length === 0 && <p className="py-[calc(var(--u)*20)] text-center text-[calc(var(--u)*14)]" style={{ color: BANK.text50 }}>{lang("UI_BILLING_NO_PAY_OPTIONS")}</p>}
        {options?.map((option, i) => {
          const Icon = option.kind === "cash" ? Banknote : option.kind === "bank" ? Landmark : WalletCards;
          const short = option.balance !== undefined && option.balance < total;
          return (
            <button
              key={option.id}
              type="button"
              disabled={busy || short}
              onClick={() => onPick(option)}
              className="relative flex w-full cursor-pointer items-center gap-[calc(var(--u)*12)] text-left transition-[opacity,transform,translate,scale,rotate] duration-150 active:scale-[0.985] disabled:cursor-default disabled:opacity-40"
              style={{ height: `calc(var(--u) * ${ROW_H})` }}
            >
              <span className="flex size-[calc(var(--u)*38)] shrink-0 items-center justify-center rounded-full" style={{ background: "rgba(54,255,159,0.12)", color: BANK.green }}>
                <Icon className="size-[calc(var(--u)*18)]" strokeWidth={2} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*5)]">
                <span className="truncate text-[calc(var(--u)*15)] leading-[1.3] font-semibold text-white">{option.label || lang(KIND_LANG[option.kind] ?? "UI_BILLING_KIND_BANK")}</span>
                <span className="text-[calc(var(--u)*12)] leading-none tabular-nums" style={{ color: short ? BANK.red : BANK.text50 }}>
                  {option.balance === undefined ? lang("UI_BILLING_BALANCE_HIDDEN") : formatBankMoney(option.balance)}
                </span>
              </span>
              <ChevronRight className="size-[calc(var(--u)*16)] shrink-0" style={{ color: BANK.text50 }} strokeWidth={2} />
              {i < options.length - 1 && <span className="pointer-events-none absolute right-0 bottom-0 left-[calc(var(--u)*50)] h-px" style={{ background: BANK.line }} />}
            </button>
          );
        })}
      </div>
    </Sheet>
  );
}
