import { useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Check, Inbox, X } from "lucide-react";
import { useAppDispatch } from "@/app/hooks";
import { setRequestsOpen } from "@/store/bankSlice";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import { formatBankDate, formatBankMoney, formatIban } from "@/lib/bankFormat";
import VirtualList from "@/components/VirtualList";
import BankScreen, { SUB_SCREEN_TOP } from "@/components/apps/bank/BankScreen";
import { BANK, BANK_EMPTY } from "@/components/apps/bank/bankIcons";
import { bankApi } from "@/components/apps/bank/bankApi";
import { useBankToast, useSelectedAccount } from "@/components/apps/bank/useBank";
import type { BankNotification } from "@/types/bank";
import EmptyState from "@/components/common/EmptyState";

/** Rows start under the header and the 64u toolbar, then scroll beneath both. */
const LIST_TOP = SUB_SCREEN_TOP + 64 + 8;

const ROW_H = 72;

/** Requests list: summary card, then rows with direction chip, name, kind + amount, date and the actions. */
export default function RequestsScreen() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const account = useSelectedAccount();
  const rows = account?.notifications ?? [];
  const incoming = rows.filter((r) => r.type === "wants").length;
  const outgoing = rows.length - incoming;

  return (
    <BankScreen edgeHeight={LIST_TOP + 20} title={lang("UI_BANK_REQUESTS_TITLE")} onBack={() => dispatch(setRequestsOpen(false))}>
      {(onScroll) => (
        <div className="absolute inset-0">
          <div className="absolute inset-x-0 z-20 mx-[calc(var(--u)*10)] flex h-[calc(var(--u)*64)] items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*14)] px-[calc(var(--u)*14)]" style={{ top: `calc(var(--u) * ${SUB_SCREEN_TOP})`, background: BANK.bar }}>
            <span className="flex size-[calc(var(--u)*36)] shrink-0 items-center justify-center rounded-full bg-[rgba(255,255,255,0.06)] text-white">
              <Inbox className="size-[calc(var(--u)*18)]" strokeWidth={2} />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*5)]">
              <span className="text-[calc(var(--u)*15)] leading-none font-medium text-white">{lang("UI_BANK_REQUESTS_TITLE")}</span>
              <span className="truncate text-[calc(var(--u)*12)] leading-[1.3]" style={{ color: BANK.text50 }}>
                {rows.length === 0 ? lang("UI_BANK_REQUESTS_EMPTY") : lang("UI_BANK_REQUESTS_SUMMARY", incoming, outgoing)}
              </span>
            </span>
            {incoming > 0 && (
              <span className="flex h-[calc(var(--u)*24)] min-w-[calc(var(--u)*24)] shrink-0 items-center justify-center rounded-full bg-[#e52323] px-[calc(var(--u)*8)] text-[calc(var(--u)*13)] leading-none font-semibold text-white tabular-nums">
                {incoming}
              </span>
            )}
          </div>
          <VirtualList<BankNotification>
            items={rows}
            getItemKey={(row) => row.id}
            estimateSize={ROW_H}
            paddingStart={LIST_TOP}
            paddingEnd={40}
            onScroll={onScroll}
            className="absolute inset-0 px-[calc(var(--u)*10)]"
            empty={
              <EmptyState icon={Inbox} theme={BANK_EMPTY} size="md" desc={lang("UI_BANK_REQUESTS_EMPTY")} style={{ paddingTop: `calc(var(--u) * ${LIST_TOP + 50})` }} />
            }
            renderItem={(row) => <RequestRow row={row} />}
          />
        </div>
      )}
    </BankScreen>
  );
}

function RequestRow({ row }: { row: BankNotification }) {
  const lang = useLang();
  const toast = useBankToast();
  const [busy, setBusy] = useState(false);
  const incoming = row.type === "wants";
  const color = incoming ? BANK.red : BANK.green;

  const act = async (action: "sendMoney" | "cancelWantsMoneyRequest" | "cancelAsk") => {
    if (busy) return;
    setBusy(true);
    try {
      toast(await bankApi.notification(row.id, action));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative flex items-center gap-[calc(var(--u)*12)]" style={{ height: `calc(var(--u) * ${ROW_H})` }}>
      <span className="flex size-[calc(var(--u)*36)] shrink-0 items-center justify-center rounded-full" style={{ background: `${color}1f`, color }}>
        {incoming ? <ArrowUpRight className="size-[calc(var(--u)*17)]" strokeWidth={2.2} /> : <ArrowDownLeft className="size-[calc(var(--u)*17)]" strokeWidth={2.2} />}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*6)]">
        <p className="truncate text-[calc(var(--u)*15)] leading-[1.3] font-semibold text-white">{row.targetName || formatIban(row.targetIban)}</p>
        <div className="flex items-center gap-[calc(var(--u)*6)] text-[calc(var(--u)*12)] leading-none">
          <span className="rounded-full bg-[rgba(255,255,255,0.06)] px-[calc(var(--u)*6)] py-[calc(var(--u)*3)] font-medium tracking-[0.04em] uppercase" style={{ color: BANK.text70 }}>
            {lang(incoming ? "UI_BANK_REQ_WANTS" : "UI_BANK_REQ_ASK")}
          </span>
          <span className="text-[calc(var(--u)*14)] font-semibold tabular-nums">
            <span className="text-white">{formatBankMoney(Math.abs(row.amount))}</span>
          </span>
          <span className="ml-auto" style={{ color: BANK.text50 }}>
            {formatBankDate(row.timestamp)}
          </span>
        </div>
      </div>
      {incoming ? (
        <>
          <RoundAction onPress={() => act("sendMoney")} disabled={busy} title={lang("UI_BANK_REQ_PAY")} className="bg-[#36ff9f] text-[#171717]">
            <Check className="size-[calc(var(--u)*18)]" strokeWidth={2.6} />
          </RoundAction>
          <RoundAction onPress={() => act("cancelWantsMoneyRequest")} disabled={busy} title={lang("UI_BANK_REQ_DECLINE")} className="bg-[#2c2c2c] text-white">
            <X className="size-[calc(var(--u)*18)]" strokeWidth={2.4} />
          </RoundAction>
        </>
      ) : (
        <RoundAction onPress={() => act("cancelAsk")} disabled={busy} title={lang("UI_BANK_REQ_CANCEL")} className="bg-[#2c2c2c] text-white">
          <X className="size-[calc(var(--u)*18)]" strokeWidth={2.4} />
        </RoundAction>
      )}
      <span className="pointer-events-none absolute right-0 bottom-0 left-[calc(var(--u)*48)] h-px" style={{ background: BANK.line }} />
    </div>
  );
}

function RoundAction({ onPress, disabled, title, className, children }: { onPress: () => void; disabled: boolean; title: string; className?: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onPress}
      disabled={disabled}
      title={title}
      className={cn("flex size-[calc(var(--u)*38)] shrink-0 cursor-pointer items-center justify-center rounded-full transition duration-150 hover:brightness-110 active:scale-90 disabled:opacity-50", className)}
    >
      {children}
    </button>
  );
}
