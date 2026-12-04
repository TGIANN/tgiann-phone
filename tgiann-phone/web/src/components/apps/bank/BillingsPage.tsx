import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { useAppDispatch } from "@/app/hooks";
import { setRequestsOpen } from "@/store/bankSlice";
import { useLang } from "@/hooks/useLang";
import SvgIcon from "@/components/SvgIcon";
import { BankSmallCard } from "@/components/apps/bank/BankCard";
import AccessGate from "@/components/apps/bank/AccessGate";
import { AmountField, GreenButton, TargetField } from "@/components/apps/bank/fields";
import { BANK, BANK_ICONS } from "@/components/apps/bank/bankIcons";
import { bankApi } from "@/components/apps/bank/bankApi";
import { useBankToast, useSelectedAccount } from "@/components/apps/bank/useBank";
import { useTargetField } from "@/components/apps/bank/useTargetField";

/** Billings tab (Figma 243:2156): requests entry card + "Ask for money" form card. */
export default function BillingsPage() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const toast = useBankToast();
  const account = useSelectedAccount();
  const target = useTargetField("ask");
  const [amount, setAmount] = useState(0);
  const [busy, setBusy] = useState(false);
  if (!account) return null;
  const incoming = account.notifications.filter((n) => n.type === "wants").length;
  const outgoing = account.notifications.length - incoming;

  const ask = async () => {
    if (busy || !target.value.trim() || amount <= 0) return;
    setBusy(true);
    try {
      const res = await bankApi.ask(account.iban, target.value.trim(), amount);
      if (toast(res)) {
        setAmount(0);
        target.setValue("");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-[calc(var(--u)*16)] px-[calc(var(--u)*10)] pb-[calc(var(--u)*24)]">
      <div>
        <BankSmallCard account={account} balanceLabel={lang("UI_BANK_BALANCE")} frozenLabel={lang("UI_BANK_FROZEN")} />
      </div>

      {/* Requests entry: who asks me / what I asked, one tap to the list */}
      <button
        type="button"
        onClick={() => dispatch(setRequestsOpen(true))}
        className="flex h-[calc(var(--u)*72)] w-full cursor-pointer items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*15)] px-[calc(var(--u)*14)] text-left transition duration-150 hover:brightness-110 active:scale-[0.985]"
        style={{ background: BANK.bar }}
      >
        <span className="flex size-[calc(var(--u)*40)] shrink-0 items-center justify-center rounded-full bg-[rgba(255,255,255,0.06)] text-white">
          <SvgIcon svg={BANK_ICONS.billing} className="size-[calc(var(--u)*24)]" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*4)]">
          <span className="text-[calc(var(--u)*15)] leading-none font-medium text-white">{lang("UI_BANK_REQUESTS")}</span>
          <span className="truncate text-[calc(var(--u)*13)] leading-[1.3]" style={{ color: BANK.text50 }}>
            {account.notifications.length === 0 ? lang("UI_BANK_REQUESTS_EMPTY") : lang("UI_BANK_REQUESTS_SUMMARY", incoming, outgoing)}
          </span>
        </span>
        {incoming > 0 && (
          <span className="flex h-[calc(var(--u)*24)] min-w-[calc(var(--u)*24)] shrink-0 items-center justify-center rounded-full bg-[#e52323] px-[calc(var(--u)*8)] text-[calc(var(--u)*13)] leading-none font-medium text-[#171717] tabular-nums">
            {incoming}
          </span>
        )}
        <ChevronRight className="size-[calc(var(--u)*18)] shrink-0" style={{ color: BANK.text50 }} strokeWidth={2} />
      </button>

      {/* Ask form */}
      <div>
      <AccessGate account={account} perm="can_ask">
      <div className="flex flex-col gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*15)] p-[calc(var(--u)*14)]" style={{ background: BANK.bar }}>
        <div className="flex items-center gap-[calc(var(--u)*10)]">
          <span className="flex size-[calc(var(--u)*32)] shrink-0 items-center justify-center rounded-full bg-[rgba(54,255,159,0.12)] text-[#36ff9f]">
            <SvgIcon svg={BANK_ICONS.dollar} className="size-[calc(var(--u)*20)]" />
          </span>
          <div className="min-w-0">
            <p className="text-[calc(var(--u)*15)] leading-none font-medium text-white">{lang("UI_BANK_ASK")}</p>
            <p className="mt-[calc(var(--u)*4)] text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)]" style={{ color: BANK.text70 }}>
              {lang("UI_BANK_ASK_DESC")}
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-[calc(var(--u)*8)]">
          <TargetField value={target.value} onChange={target.setValue} placeholder={lang("UI_BANK_TARGET_PLACEHOLDER")} onPick={target.pick} />
          <AmountField value={amount} onChange={setAmount} placeholder={lang("UI_BANK_AMOUNT_PLACEHOLDER")} allLabel={lang("UI_BANK_ALL")} max={account.balance} />
        </div>
        <GreenButton label={lang("UI_BANK_ASK_BUTTON")} onPress={ask} disabled={busy || amount <= 0 || !target.value.trim()} className="w-full justify-center" />
      </div>
      </AccessGate>
      </div>
    </div>
  );
}
