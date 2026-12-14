import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import RollingNumber from "@/components/common/RollingNumber";
import { moneyNumberProps } from "@/lib/money";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import { BANK } from "@/components/apps/bank/bankIcons";
import Segmented from "@/components/apps/billing/Segmented";
import StaffRow from "@/components/apps/billing/business/StaffRow";
import { useBusinessStats } from "@/components/apps/billing/business/useBusiness";
import type { BillingBusiness, BillingPeriod, BillingStats } from "@/types/billing";

const PERIODS: BillingPeriod[] = ["day", "week", "month", "all"];
const PERIOD_LANG: Record<BillingPeriod, string> = { day: "UI_BANK_PERIOD_DAY", week: "UI_BANK_PERIOD_WEEK", month: "UI_BANK_PERIOD_MONTH", all: "UI_BANK_PERIOD_ALL" };
const SKELETON_ROWS = [0, 1, 2];
/** Only answers slower than this dim the numbers; quick ones swap in place without a flash. */
const DIM_DELAY = 300;

/** Money tile. Without `value` it is its own placeholder: same box, pulsing bars where the text lands. */
function Metric({ label, value, color, sub }: { label: string; value?: number; color?: string; sub?: string | null }) {
  const anim = useAnim();
  const loading = value === undefined;
  return (
    <div className="flex min-w-0 flex-col gap-[calc(var(--u)*6)] rounded-[calc(var(--u)*14)] p-[calc(var(--u)*12)]" style={{ background: "rgba(255,255,255,0.04)" }}>
      <span className="truncate text-[calc(var(--u)*12)] leading-[1.3]" style={{ color: BANK.text50 }}>
        {label}
      </span>
      <span className="relative block h-[calc(var(--u)*19)]">
        <AnimatePresence mode="popLayout" initial={false}>
          {loading ? (
            <motion.span key="bar" {...anim.bankChart} className="absolute top-[calc(var(--u)*2)] left-0 h-[calc(var(--u)*15)] w-[70%] animate-pulse rounded-full bg-[rgba(255,255,255,0.1)]" />
          ) : (
            <motion.span key="value" {...anim.bankChart} className="block truncate text-[calc(var(--u)*19)] leading-[1.3] font-bold tracking-[-0.01em] tabular-nums transition-colors duration-200" style={{ color: color ?? "#ffffff" }}>
              <RollingNumber value={value} {...moneyNumberProps()} transition={anim.bankNumber.transition} />
            </motion.span>
          )}
        </AnimatePresence>
      </span>
      {sub !== undefined && (
        <span className="relative block h-[calc(var(--u)*11)] overflow-hidden text-[calc(var(--u)*11)] leading-none" style={{ color: BANK.text50 }}>
          <AnimatePresence mode="popLayout" initial={false}>
            {sub === null ? (
              <motion.span key="bar" {...anim.bankChart} className="block h-full w-[55%] animate-pulse rounded-full bg-[rgba(255,255,255,0.06)]" />
            ) : (
              <motion.span key={sub} {...anim.bankValue} className="block truncate">
                {sub}
              </motion.span>
            )}
          </AnimatePresence>
        </span>
      )}
    </div>
  );
}

function SkeletonRow() {
  return (
    <div className="flex h-[calc(var(--u)*44)] animate-pulse items-center gap-[calc(var(--u)*10)]">
      <span className="size-[calc(var(--u)*14)] rounded-full bg-[rgba(255,255,255,0.08)]" />
      <span className="flex flex-1 flex-col gap-[calc(var(--u)*6)]">
        <span className="h-[calc(var(--u)*11)] w-[50%] rounded-full bg-[rgba(255,255,255,0.1)]" />
        <span className="h-[calc(var(--u)*9)] w-[35%] rounded-full bg-[rgba(255,255,255,0.06)]" />
      </span>
      <span className="h-[calc(var(--u)*12)] w-[calc(var(--u)*56)] rounded-full bg-[rgba(255,255,255,0.08)]" />
    </div>
  );
}

/**
 * Period switch, four money tiles and the employees who brought in the most. The first load pulses placeholders in the
 * final layout; another period keeps the last numbers (dimmed while loading) and rolls them to the new values. Staff rows
 * grow in and collapse out by employee, so the card height follows smoothly.
 */
export default function BusinessStats({ business }: { business: BillingBusiness }) {
  const anim = useAnim();
  const lang = useLang();
  const [period, setPeriod] = useState<BillingPeriod>("week");
  const { stats, loading } = useBusinessStats(business, period);
  const [shown, setShown] = useState<BillingStats | null>(null);
  if (stats && stats !== shown) setShown(stats);
  const staff = shown?.staff ?? [];
  const [slowPeriod, setSlowPeriod] = useState<BillingPeriod | null>(null);
  useEffect(() => {
    if (!loading) return;
    const id = window.setTimeout(() => setSlowPeriod(period), DIM_DELAY);
    return () => window.clearTimeout(id);
  }, [loading, period]);
  const dim = loading && shown !== null && slowPeriod === period;

  return (
    <div className="flex flex-col gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*18)] p-[calc(var(--u)*12)]" style={{ background: BANK.bar }}>
      <Segmented id="billing-business-period" value={period} options={PERIODS.map((p) => ({ value: p, label: lang(PERIOD_LANG[p]) }))} onChange={setPeriod} />
      <div className={cn("flex flex-col transition-opacity duration-300", dim && "opacity-55")}>
        <div className="grid grid-cols-2 gap-[calc(var(--u)*8)]">
          <Metric label={lang("UI_BILLING_BIZ_REVENUE")} value={shown?.revenue} color={BANK.green} sub={shown ? lang("UI_BILLING_BIZ_PAID_COUNT", shown.paidCount) : null} />
          <Metric label={lang("UI_BILLING_BIZ_OPEN")} value={shown?.openTotal} color={shown && shown.openCount > 0 ? "#ff9f0a" : undefined} sub={shown ? lang("UI_BILLING_BIZ_OPEN_COUNT", shown.openCount) : null} />
          <Metric label={lang("UI_BILLING_BIZ_VAT")} value={shown?.vat} />
          <Metric label={lang("UI_BILLING_BIZ_COMMISSION")} value={shown?.commission} />
        </div>
        <AnimatePresence initial={false}>
          {(!shown || staff.length > 0) && (
            <motion.div key="staff-head" {...anim.bankExpand} className="overflow-hidden">
              <p className="pt-[calc(var(--u)*14)] pb-[calc(var(--u)*4)] text-[calc(var(--u)*12)] leading-none font-medium tracking-[0.04em] uppercase" style={{ color: BANK.text50 }}>
                {lang("UI_BILLING_BIZ_TOP_STAFF")}
              </p>
            </motion.div>
          )}
          {!shown &&
            SKELETON_ROWS.map((i) => (
              <motion.div key={`skeleton-${i}`} {...anim.bankExpand} className="overflow-hidden">
                <SkeletonRow />
              </motion.div>
            ))}
          {staff.map((member, i) => (
            <motion.div key={member.citizenid} {...anim.bankExpand} className="overflow-hidden">
              <StaffRow member={member} rank={i + 1} divider={i < staff.length - 1} />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
