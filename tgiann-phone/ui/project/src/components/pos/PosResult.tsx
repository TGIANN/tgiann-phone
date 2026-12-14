import { motion } from "motion/react";
import { useAppSelector } from "@/app/hooks";
import { useAnim } from "@/lib/anim";
import { formatBankMoney } from "@/lib/bankFormat";
import { useResultText } from "@/components/pos/device/useResultText";

/** Terminal screen after the charge: status badge, message and the paid amount. */
export default function PosResult() {
  const anim = useAnim();
  const charged = useAppSelector((s) => s.pos.charged);
  const view = useResultText();
  if (!view) return null;
  const Icon = view.view.icon;
  const paid = view.status === "paid";

  return (
    <div className="flex h-full flex-col items-center justify-center gap-[1.2vh] p-[1.4vh] text-center">
      <motion.span {...anim.popIn} className="flex size-[6vh] items-center justify-center rounded-full" style={{ background: `${view.view.color}26`, color: view.view.color }}>
        <Icon className="size-[3.2vh]" />
      </motion.span>
      {paid && <span className="text-[3vh] leading-none font-semibold tabular-nums">{formatBankMoney(charged)}</span>}
      <span className="line-clamp-3 text-[1.4vh] leading-[1.4] font-semibold" style={{ color: view.view.color }}>
        {view.text}
      </span>
    </div>
  );
}
