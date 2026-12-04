import { useState } from "react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import SvgIcon from "@/components/SvgIcon";
import { BankSmallCard } from "@/components/apps/bank/BankCard";
import AccessGate from "@/components/apps/bank/AccessGate";
import { AmountField, GreenButton, NoteField, TargetField } from "@/components/apps/bank/fields";
import { BANK, BANK_ICONS } from "@/components/apps/bank/bankIcons";
import { bankApi } from "@/components/apps/bank/bankApi";
import { useBankToast, useSelectedAccount } from "@/components/apps/bank/useBank";
import { useTargetField } from "@/components/apps/bank/useTargetField";

/** Transfer tab (Figma 243:2088): slim card, IBAN / number target, amount, Transfer. */
export default function TransferPage() {
  const lang = useLang();
  const toast = useBankToast();
  const account = useSelectedAccount();
  const target = useTargetField("transfer");
  const [amount, setAmount] = useState(0);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const simple = useAppSelector((s) => s.bank.simple);
  if (!account) return null;

  const send = async () => {
    if (busy || !target.value.trim() || amount <= 0) return;
    setBusy(true);
    try {
      const res = await bankApi.transfer(account.iban, target.value.trim(), amount, note.trim() || undefined);
      if (toast(res)) {
        setAmount(0);
        setNote("");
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
      <div>
      <AccessGate account={account} perm="can_transfer">
      <div className="flex flex-col gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*15)] p-[calc(var(--u)*14)]" style={{ background: BANK.bar }}>
        <div className="flex items-center gap-[calc(var(--u)*10)]">
          <span className="flex size-[calc(var(--u)*32)] shrink-0 items-center justify-center rounded-full bg-[rgba(54,255,159,0.12)] text-[#36ff9f]">
            <SvgIcon svg={BANK_ICONS.transfer} className="size-[calc(var(--u)*20)]" />
          </span>
          <div className="min-w-0">
            <p className="text-[calc(var(--u)*15)] leading-none font-medium text-white">{lang("UI_BANK_TRANSFER")}</p>
            <p className="mt-[calc(var(--u)*4)] text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)]" style={{ color: BANK.text70 }}>
              {lang(simple ? "UI_BANK_SIMPLE_SEND_DESC" : "UI_BANK_TRANSFER_DESC")}
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-[calc(var(--u)*8)]">
          <TargetField value={target.value} onChange={target.setValue} placeholder={lang(simple ? "UI_BANK_TARGET_NUMBER_PLACEHOLDER" : "UI_BANK_TARGET_PLACEHOLDER")} onPick={target.pick} />
          <AmountField value={amount} onChange={setAmount} placeholder={lang("UI_BANK_AMOUNT_PLACEHOLDER")} allLabel={lang("UI_BANK_ALL")} max={account.balance} />
          <NoteField value={note} onChange={setNote} placeholder={lang("UI_BANK_NOTE_PLACEHOLDER")} />
        </div>
        <GreenButton label={lang("UI_BANK_TRANSFER")} onPress={send} disabled={busy || amount <= 0 || !target.value.trim()} className="w-full justify-center" />
      </div>
      </AccessGate>
      </div>
    </div>
  );
}
