import { motion } from "motion/react";
import { Lock, Snowflake } from "lucide-react";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { BANK } from "@/components/apps/bank/bankIcons";
import type { BankAccount, BankPerm } from "@/types/bank";

/** Wraps an action form: a frozen account or a missing permission shows a locked card instead of the form. */
export default function AccessGate({ account, perm, children }: { account: BankAccount; perm: BankPerm; children: React.ReactNode }) {
  const anim = useAnim();
  const lang = useLang();
  const frozen = account.frozen === true;
  const denied = !frozen && account.perms?.[perm] === false;
  if (!frozen && !denied) return <>{children}</>;

  return (
    <motion.div {...anim.fade} className="flex flex-col items-center gap-[calc(var(--u)*10)] rounded-[calc(var(--u)*15)] px-[calc(var(--u)*14)] py-[calc(var(--u)*28)] text-center" style={{ background: BANK.bar }}>
      <span className="flex size-[calc(var(--u)*48)] items-center justify-center rounded-full" style={{ background: frozen ? "rgba(229,35,35,0.15)" : "rgba(255,255,255,0.06)", color: frozen ? BANK.red : "#ffffff" }}>
        {frozen ? <Snowflake className="size-[calc(var(--u)*22)]" strokeWidth={2} /> : <Lock className="size-[calc(var(--u)*22)]" strokeWidth={2} />}
      </span>
      <p className="text-[calc(var(--u)*15)] leading-none font-medium text-white">{lang(frozen ? "UI_BANK_FROZEN_TITLE" : "UI_BANK_LOCKED_TITLE")}</p>
      <p className="text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ color: BANK.text50 }}>
        {lang(frozen ? "UI_BANK_FROZEN_DESC" : "UI_BANK_LOCKED_DESC")}
      </p>
    </motion.div>
  );
}
