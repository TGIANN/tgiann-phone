import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setHistoryDetail } from "@/store/bankSlice";
import { useLang } from "@/hooks/useLang";
import { historyText } from "@/lib/bankHistory";
import { cn } from "@/lib/utils";
import { formatBankDate, formatBankMoney, maskIban } from "@/lib/bankFormat";
import { BANK } from "@/components/apps/bank/bankIcons";
import { HISTORY_ROW } from "@/components/apps/bank/historyMeta";
import type { BankHistory } from "@/types/bank";

export const HISTORY_ROW_H = 60;
export const HISTORY_ROW_COMPACT_H = 46;

/** Movement row: direction chip, who + note or type, signed amount and date. Height HISTORY_ROW_H. Tap opens the detail screen. */
export default function HistoryRow({ row, divider = true, compact = false, className }: { row: BankHistory; divider?: boolean; compact?: boolean; className?: string }) {
  const lang = useLang();
  const dispatch = useAppDispatch();
  const code = useAppSelector((s) => s.lang.current);
  const meta = HISTORY_ROW[row.type] ?? HISTORY_ROW.outcome;
  const who = row.targetName || historyText(row, "name", code) || (row.targetIban ? maskIban(row.targetIban) : lang(meta.langKey));
  const sub = historyText(row, "note", code) || (row.targetIban ? lang(meta.langKey) : "");
  return (
    <div onClick={() => dispatch(setHistoryDetail(row))} className={cn("relative flex cursor-pointer items-center gap-[calc(var(--u)*12)] transition-opacity duration-150 active:opacity-60", className)} style={{ height: `calc(var(--u) * ${compact ? HISTORY_ROW_COMPACT_H : HISTORY_ROW_H})` }}>
      <span className={cn("flex shrink-0 items-center justify-center rounded-full", compact ? "size-[calc(var(--u)*30)]" : "size-[calc(var(--u)*36)]")} style={{ background: `${meta.color}1f`, color: meta.color }}>
        <meta.icon className={compact ? "size-[calc(var(--u)*14)]" : "size-[calc(var(--u)*17)]"} strokeWidth={2.2} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*5)]">
        <span className="truncate text-[calc(var(--u)*15)] leading-[1.3] font-semibold text-white">{who}</span>
        <span className="truncate text-[calc(var(--u)*12)] leading-[1.3]" style={{ color: BANK.text50 }}>
          {sub ? `${sub} · ` : ""}
          {formatBankDate(row.timestamp)}
        </span>
      </span>
      <span className="shrink-0 text-[calc(var(--u)*15)] leading-none font-semibold tabular-nums">
        <span style={{ color: meta.color }}>{meta.positive ? "+" : "-"}</span>
        <span className="text-white">{formatBankMoney(Math.abs(row.amount))}</span>
      </span>
      {divider && <span className={cn("pointer-events-none absolute right-0 bottom-0 h-px", compact ? "left-[calc(var(--u)*42)]" : "left-[calc(var(--u)*48)]")} style={{ background: BANK.line }} />}
    </div>
  );
}
