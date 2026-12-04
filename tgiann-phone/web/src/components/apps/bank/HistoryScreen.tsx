import { useStreamerHides } from "@/lib/streamer";
import { Lock } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setHistoryOpen } from "@/store/bankSlice";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import VirtualList from "@/components/VirtualList";
import BankScreen, { SUB_SCREEN_TOP } from "@/components/apps/bank/BankScreen";
import HistoryRow, { HISTORY_ROW_H } from "@/components/apps/bank/HistoryRow";
import PeriodPill from "@/components/apps/bank/PeriodPill";
import { BANK_EMPTY } from "@/components/apps/bank/bankIcons";
import { useBankHistory, useSelectedAccount } from "@/components/apps/bank/useBank";
import type { BankHistory } from "@/types/bank";
import EmptyState from "@/components/common/EmptyState";

/** Rows start under the header and the 34u toolbar, then scroll beneath both. */
const LIST_TOP = SUB_SCREEN_TOP + 34 + 8;

/** History screen: bar with the period pill under it, movement rows scrolling under the header dim. */
export default function HistoryScreen() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const account = useSelectedAccount();
  const period = useAppSelector((s) => s.bank.period);
  const { rows, firstLoad, dim } = useBankHistory(account?.iban, period);
  const streamerBank = useStreamerHides("bank");
  const hidden = account?.hideBalance === true || streamerBank;

  return (
    <BankScreen edgeHeight={LIST_TOP + 20} title={lang("UI_BANK_HISTORY")} onBack={() => dispatch(setHistoryOpen(false))}>
      {(onScroll) => (
        <div className="absolute inset-0">
          <div className="absolute inset-x-0 z-20 flex justify-end px-[calc(var(--u)*10)]" style={{ top: `calc(var(--u) * ${SUB_SCREEN_TOP})` }}>
            <PeriodPill group="bank-history-period" />
          </div>
          <VirtualList<BankHistory>
            items={hidden ? [] : rows}
            getItemKey={(row) => row.id}
            estimateSize={HISTORY_ROW_H}
            paddingStart={LIST_TOP}
            paddingEnd={40}
            loading={!hidden && firstLoad}
            onScroll={onScroll}
            className={cn("absolute inset-0 px-[calc(var(--u)*10)] transition-opacity duration-300", !hidden && dim && "opacity-55")}
            empty={
              <EmptyState icon={Lock} theme={BANK_EMPTY} size="md" desc={lang(hidden ? "UI_BANK_HISTORY_HIDDEN" : "UI_BANK_HISTORY_EMPTY")} style={{ paddingTop: `calc(var(--u) * ${LIST_TOP + 60})` }} />
            }
            renderItem={(row) => <HistoryRow row={row} />}
          />
        </div>
      )}
    </BankScreen>
  );
}
