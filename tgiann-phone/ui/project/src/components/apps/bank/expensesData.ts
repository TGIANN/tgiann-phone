import { BANK } from "@/components/apps/bank/bankIcons";
import type { BankHistory, BankHistoryType } from "@/types/bank";

/** Legend order + palette (design: Deposit green, Withdrawal red, Refill grey; Sent gets the accent blue). */
export const CATEGORIES: { id: BankHistoryType; langKey: string; color: string }[] = [
  { id: "deposit", langKey: "UI_BANK_CAT_DEPOSIT", color: BANK.green },
  { id: "withdraw", langKey: "UI_BANK_CAT_WITHDRAW", color: BANK.red },
  { id: "income", langKey: "UI_BANK_CAT_RECEIVED", color: BANK.grey },
  { id: "outcome", langKey: "UI_BANK_CAT_SENT", color: BANK.blue },
];

interface Slice {
  id: BankHistoryType;
  total: number;
}

export function summarize(rows: BankHistory[]): { slices: Slice[]; total: number; net: number } {
  const totals: Record<BankHistoryType, number> = { deposit: 0, withdraw: 0, income: 0, outcome: 0 };
  for (const row of rows) totals[row.type] = (totals[row.type] ?? 0) + Number(row.amount || 0);
  const slices = CATEGORIES.map((c) => ({ id: c.id, total: totals[c.id] }));
  const total = slices.reduce((n, s) => n + s.total, 0);
  const net = totals.deposit + totals.income - totals.withdraw - totals.outcome;
  return { slices, total, net };
}
