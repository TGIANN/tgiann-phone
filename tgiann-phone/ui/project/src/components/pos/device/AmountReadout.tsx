import { motion } from "motion/react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { formatMoney } from "@/lib/money";
import { POS } from "@/components/pos/device/tuning";

/** Large right-aligned amount with a blinking entry caret. */
export default function AmountReadout() {
  const lang = useLang();
  const amount = useAppSelector((s) => s.pos.draft.amount);
  const text = formatMoney(Number(amount));

  return (
    <div className="flex flex-col gap-[0.6vh]">
      <span className="text-[1.2vh] leading-none font-medium uppercase tracking-wide" style={{ color: POS.text50 }}>
        {lang("UI_BILLING_POS_AMOUNT")}
      </span>
      <div className="flex h-[4.6vh] items-center justify-end overflow-hidden">
        <span className="truncate text-[4vh] leading-none font-semibold tabular-nums" style={{ color: amount ? "#ffffff" : POS.text50 }}>
          {text}
        </span>
        <motion.span
          aria-hidden
          className="ml-[0.5vh] h-[3.6vh] w-[0.3vh] shrink-0 rounded-full"
          style={{ background: POS.green }}
          animate={{ opacity: [1, 1, 0, 0] }}
          transition={{ duration: 1.06, times: [0, 0.5, 0.5, 1], repeat: Infinity, ease: "linear" }}
        />
      </div>
    </div>
  );
}
