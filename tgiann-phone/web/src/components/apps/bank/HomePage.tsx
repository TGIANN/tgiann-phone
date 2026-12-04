import { useStreamerHides } from "@/lib/streamer";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronRight, History, Lock, MapPin } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setHistoryOpen } from "@/store/bankSlice";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import BankCardCarousel from "@/components/apps/bank/BankCardCarousel";
import ExpensesChart from "@/components/apps/bank/ExpensesChart";
import HistoryRow from "@/components/apps/bank/HistoryRow";
import { bankApi } from "@/components/apps/bank/bankApi";
import { useBankHistory, useBankToast, useSelectedAccount } from "@/components/apps/bank/useBank";
import { BANK } from "@/components/apps/bank/bankIcons";

const RECENT_COUNT = 3;

/** Home tab: card track, shortcuts, expenses donut with legend, the last movements. Sized to fit without scrolling. */
export default function HomePage() {
  const dispatch = useAppDispatch();
  const anim = useAnim();
  const lang = useLang();
  const toast = useBankToast();
  const account = useSelectedAccount();
  const period = useAppSelector((s) => s.bank.period);
  // the simple bank (ai-core ledger) has no ATM list to mark
  const simple = useAppSelector((s) => s.bank.simple);
  const { rows, firstLoad, shownPeriod, dim } = useBankHistory(account?.iban, period);
  const [marking, setMarking] = useState(false);
  const streamerBank = useStreamerHides("bank");
  const hidden = account?.hideBalance === true || streamerBank;
  const recent = hidden ? [] : rows.slice(0, RECENT_COUNT);

  const markAtm = async () => {
    if (marking) return;
    setMarking(true);
    try {
      const res = await bankApi.markAtm();
      toast(res?.ok ? { ok: true, message: "UI_BANK_ATM_MARKED", params: [res.distance ?? 0] } : { ok: false, message: "UI_BANK_ATM_NOT_FOUND" });
    } finally {
      setMarking(false);
    }
  };

  const openHistory = () => dispatch(setHistoryOpen(true));

  return (
    <div className="flex h-full flex-col gap-[calc(var(--u)*18)] px-[calc(var(--u)*12)] pb-[calc(var(--u)*6)]">
      <div>
        <BankCardCarousel onCardPress={openHistory} />
      </div>

      <div className="flex gap-[calc(var(--u)*8)]">
        <ShortcutButton icon={<History className="size-[calc(var(--u)*16)]" strokeWidth={2.2} />} label={lang("UI_BANK_HISTORY")} onPress={openHistory} />
        {!simple && <ShortcutButton icon={<MapPin className="size-[calc(var(--u)*16)]" strokeWidth={2.2} />} label={lang("UI_BANK_NEAREST_ATM")} onPress={markAtm} busy={marking} />}
      </div>

      <div>
        <ExpensesChart rows={hidden ? [] : rows} period={shownPeriod} dim={!hidden && dim} hidden={hidden} />
      </div>

      <div className="flex min-h-0 flex-1 flex-col">
        <button type="button" onClick={openHistory} className="flex h-[calc(var(--u)*28)] w-full cursor-pointer items-center justify-between text-left transition duration-150 active:opacity-70">
          <span className="text-[calc(var(--u)*15)] leading-none font-medium text-white">{lang("UI_BANK_RECENT")}</span>
          <span className="flex items-center gap-[calc(var(--u)*2)] text-[calc(var(--u)*13)] leading-none font-medium text-[#2f69ff]">
            {lang("UI_BANK_SEE_ALL")}
            <ChevronRight className="size-[calc(var(--u)*14)]" strokeWidth={2.4} />
          </span>
        </button>
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[calc(var(--u)*14)] px-[calc(var(--u)*12)]" style={{ background: BANK.bar }}>
          {hidden ? (
            <EmptyNote icon={<Lock className="size-[calc(var(--u)*16)]" strokeWidth={2} />} text={lang("UI_BANK_HISTORY_HIDDEN")} />
          ) : recent.length === 0 ? (
            <EmptyNote text={lang(firstLoad ? "UI_BANK_LOADING" : "UI_BANK_HISTORY_EMPTY")} />
          ) : (
            // New movements slide in on top (table insert); rows present at mount stay still
            <AnimatePresence initial={false}>
              {recent.map((row, i) => (
                <motion.div key={row.id} {...anim.bankRow}>
                  <HistoryRow row={row} compact divider={i < recent.length - 1} />
                </motion.div>
              ))}
            </AnimatePresence>
          )}
        </div>
      </div>
    </div>
  );
}

function EmptyNote({ icon, text }: { icon?: React.ReactNode; text: string }) {
  return (
    <div className="flex flex-1 items-center justify-center gap-[calc(var(--u)*8)] py-[calc(var(--u)*16)] text-[calc(var(--u)*13)] leading-none" style={{ color: BANK.text50 }}>
      {icon}
      {text}
    </div>
  );
}

function ShortcutButton({ icon, label, onPress, busy = false }: { icon: React.ReactNode; label: string; onPress: () => void; busy?: boolean }) {
  return (
    <button
      type="button"
      onClick={onPress}
      disabled={busy}
      className={cn("flex h-[calc(var(--u)*40)] flex-1 cursor-pointer items-center justify-center gap-[calc(var(--u)*8)] rounded-full border text-[calc(var(--u)*14)] leading-none font-medium text-white transition duration-150 hover:bg-[rgba(255,255,255,0.06)] active:scale-96 disabled:opacity-60")}
      style={{ borderColor: BANK.line }}
    >
      <span className="text-[#36ff9f]">{icon}</span>
      {label}
    </button>
  );
}
