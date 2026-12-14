import { motion } from "motion/react";
import { Nfc } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { formatBankMoney } from "@/lib/bankFormat";
import { POS } from "@/components/pos/device/tuning";

const RING = { duration: 1.8, repeat: Infinity, ease: "easeOut" } as const;

/** Contactless prompt with the running amount and a bar that drains over the request timeout. */
export default function ScreenWaiting() {
  const lang = useLang();
  const timeout = useAppSelector((s) => s.pos.timeout);
  const charged = useAppSelector((s) => s.pos.charged);
  const requestId = useAppSelector((s) => s.pos.requestId);

  return (
    <div className="flex h-full flex-col items-center justify-between p-[1.4vh] text-center">
      <div className="relative mt-[0.6vh] flex size-[6.4vh] items-center justify-center">
        {[0, 0.9].map((delay) => (
          <motion.span key={delay} aria-hidden className="absolute inset-0 rounded-full border-[0.2vh]" style={{ borderColor: POS.green }} initial={{ transform: "scale(1)", opacity: 0.5 }} animate={{ transform: "scale(1.7)", opacity: 0 }} transition={{ ...RING, delay }} />
        ))}
        <motion.span
          className="flex size-full items-center justify-center rounded-full"
          style={{ background: "rgba(54,255,159,0.12)", color: POS.green }}
          animate={{ transform: ["scale(1)", "scale(1.06)", "scale(1)"] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
        >
          <Nfc className="size-[3.2vh]" />
        </motion.span>
      </div>
      <span className="text-[3vh] leading-none font-semibold tabular-nums">{formatBankMoney(charged)}</span>
      <span className="line-clamp-2 text-[1.2vh] leading-[1.4] font-medium" style={{ color: POS.text70 }}>
        {lang("UI_BILLING_POS_WAITING", formatBankMoney(charged))}
      </span>
      <div className="h-[0.4vh] w-full shrink-0 overflow-hidden rounded-full bg-[rgba(255,255,255,0.08)]">
        <motion.div
          key={requestId ?? 0}
          className="h-full w-full rounded-full"
          style={{ background: POS.green, originX: 0 }}
          initial={{ scaleX: 1 }}
          animate={{ scaleX: 0 }}
          transition={{ duration: timeout, ease: "linear" }}
        />
      </div>
    </div>
  );
}
