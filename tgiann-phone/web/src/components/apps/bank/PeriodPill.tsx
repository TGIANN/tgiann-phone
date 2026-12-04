import type { FC } from "react";
import { CalendarDays, CalendarRange, Infinity as InfinityIcon, Sun, type LucideIcon } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setBankPeriod } from "@/store/bankSlice";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import Segmented from "@/components/common/Segmented";
import { BANK_SEGMENTED } from "@/components/apps/bank/bankIcons";
import type { BankPeriod } from "@/types/bank";

const PERIODS: { id: BankPeriod; langKey: string; icon: LucideIcon }[] = [
  { id: "day", langKey: "UI_BANK_PERIOD_DAY", icon: Sun },
  { id: "week", langKey: "UI_BANK_PERIOD_WEEK", icon: CalendarRange },
  { id: "month", langKey: "UI_BANK_PERIOD_MONTH", icon: CalendarDays },
  { id: "all", langKey: "UI_BANK_PERIOD_ALL", icon: InfinityIcon },
];

/** Day / week / month / all segmented pill with icons, bank skin of the shared segmented control. */
const PeriodPill: FC<{ group?: string }> = () => {
  const dispatch = useAppDispatch();
  const anim = useAnim();
  const lang = useLang();
  const period = useAppSelector((s) => s.bank.period);
  return (
    <Segmented<BankPeriod>
      value={period}
      options={PERIODS.map((p) => ({ value: p.id, label: lang(p.langKey), icon: p.icon }))}
      onChange={(id) => dispatch(setBankPeriod(id))}
      theme={BANK_SEGMENTED}
      size="xs"
      transition={anim.bankThumb.transition}
      className="w-full shrink-0"
    />
  );
};

export default PeriodPill;
