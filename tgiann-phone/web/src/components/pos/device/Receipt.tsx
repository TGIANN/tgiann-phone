import { useState } from "react";
import { motion } from "motion/react";
import { Check, X } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { formatBankDate, formatBankMoney } from "@/lib/bankFormat";
import { senderKey } from "@/store/billingSlice";
import { useResultText } from "@/components/pos/device/useResultText";
import { POS } from "@/components/pos/device/tuning";

const TEETH = 14;
const TOOTH = "0.7vh";

const ZIGZAG = `polygon(0 0, 100% 0, ${Array.from({ length: TEETH * 2 + 1 }, (_, i) => {
  const x = 100 - (i * 100) / (TEETH * 2);
  return `${x}% ${i % 2 === 0 ? `calc(100% - ${TOOTH})` : "100%"}`;
}).join(", ")})`;

const PRINT = { duration: 0.7, ease: [0.22, 1, 0.36, 1] } as const;

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-[1vh]">
      <span className="shrink-0" style={{ color: POS.paperMuted }}>
        {label}
      </span>
      <span className="truncate text-right font-semibold tabular-nums">{value}</span>
    </div>
  );
}

/** Printed slip that feeds out of the printer slot under the screen. */
export default function Receipt() {
  const lang = useLang();
  const view = useResultText();
  const sender = useAppSelector((s) => s.pos.senders.find((x) => senderKey(x) === s.pos.draft.sender)?.label ?? "");
  const charged = useAppSelector((s) => s.pos.charged);
  const draftAmount = useAppSelector((s) => s.pos.draft.amount);
  const [printedAt] = useState(() => Date.now());
  if (!view) return null;
  const paid = view.status === "paid";
  const StatusIcon = paid ? Check : X;

  return (
    <motion.div
      initial={{ y: "-100%" }}
      animate={{ y: "0%" }}
      exit={{ y: "-100%", transition: { duration: 0.3, ease: "easeIn" } }}
      transition={PRINT}
      className="mx-auto flex w-[24vh] flex-col gap-[0.8vh] bg-white px-[1.4vh] pt-[1.2vh] pb-[2vh] text-[1.2vh] leading-[1.3]"
      style={{ color: POS.paperInk, clipPath: ZIGZAG, boxShadow: "0 0.4vh 1vh rgba(0,0,0,0.35)" }}
    >
      <div className="flex items-start gap-[0.6vh] font-bold" style={{ color: view.view.paper }}>
        <StatusIcon className="mt-[0.1vh] size-[1.4vh] shrink-0" strokeWidth={3} />
        <span className="line-clamp-2">{view.text}</span>
      </div>
      <span aria-hidden className="border-t border-dashed" style={{ borderColor: "rgba(0,0,0,0.25)" }} />
      <Row label={lang("UI_BILLING_POS_BUSINESS")} value={sender} />
      <Row label={lang("UI_BILLING_POS_AMOUNT")} value={formatBankMoney(charged || Number(draftAmount))} />
      <span className="text-right tabular-nums" style={{ color: POS.paperMuted }}>
        {formatBankDate(printedAt)}
      </span>
    </motion.div>
  );
}
