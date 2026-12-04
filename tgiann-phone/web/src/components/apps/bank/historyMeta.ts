import { ArrowDownLeft, ArrowDownToLine, ArrowUpFromLine, ArrowUpRight, type LucideIcon } from "lucide-react";
import { BANK } from "@/components/apps/bank/bankIcons";
import type { BankHistoryType } from "@/types/bank";

/** Direction chip, color and label of each movement type. */
export const HISTORY_ROW: Record<BankHistoryType, { icon: LucideIcon; color: string; langKey: string; positive: boolean }> = {
  deposit: { icon: ArrowDownToLine, color: BANK.green, langKey: "UI_BANK_CAT_DEPOSIT", positive: true },
  withdraw: { icon: ArrowUpFromLine, color: BANK.red, langKey: "UI_BANK_CAT_WITHDRAW", positive: false },
  income: { icon: ArrowDownLeft, color: BANK.green, langKey: "UI_BANK_CAT_RECEIVED", positive: true },
  outcome: { icon: ArrowUpRight, color: BANK.red, langKey: "UI_BANK_CAT_SENT", positive: false },
};
