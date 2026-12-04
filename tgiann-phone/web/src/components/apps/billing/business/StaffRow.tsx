import { AnimatePresence, motion } from "motion/react";
import RollingNumber from "@/components/common/RollingNumber";
import { moneyNumberProps } from "@/lib/money";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { formatBankMoney } from "@/lib/bankFormat";
import { BANK } from "@/components/apps/bank/bankIcons";
import type { BillingStaffStat } from "@/types/billing";

/** Leaderboard row: rank, name with invoice count and commission, revenue rolling to its new value on a period change. */
export default function StaffRow({ member, rank, divider }: { member: BillingStaffStat; rank: number; divider: boolean }) {
  const anim = useAnim();
  const lang = useLang();
  const line = lang("UI_BILLING_BIZ_STAFF_LINE", member.issued, formatBankMoney(member.commission));
  return (
    <div className="relative flex h-[calc(var(--u)*44)] items-center gap-[calc(var(--u)*10)]">
      <span className="relative w-[calc(var(--u)*18)] overflow-hidden text-[calc(var(--u)*13)] leading-none font-semibold tabular-nums" style={{ color: rank === 1 ? BANK.green : BANK.text50 }}>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={rank} {...anim.bankValue} className="block">
            {rank}
          </motion.span>
        </AnimatePresence>
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*4)]">
        <span className="truncate text-[calc(var(--u)*14)] leading-[1.3] font-medium text-white">{member.name}</span>
        <span className="relative block h-[calc(var(--u)*11)] overflow-hidden text-[calc(var(--u)*11)] leading-none" style={{ color: BANK.text50 }}>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span key={line} {...anim.bankValue} className="block truncate">
              {line}
            </motion.span>
          </AnimatePresence>
        </span>
      </span>
      <span className="text-[calc(var(--u)*14)] leading-none font-semibold tabular-nums" style={{ color: BANK.green }}>
        <RollingNumber value={member.revenue} {...moneyNumberProps()} transition={anim.bankNumber.transition} />
      </span>
      {divider && <span className="pointer-events-none absolute right-0 bottom-0 left-[calc(var(--u)*28)] h-px" style={{ background: BANK.line }} />}
    </div>
  );
}
