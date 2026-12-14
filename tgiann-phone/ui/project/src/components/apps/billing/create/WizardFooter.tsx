import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft } from "lucide-react";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { BANK, BANK_ICONS } from "@/components/apps/bank/bankIcons";
import { GreenButton } from "@/components/apps/bank/fields";
import { WIZARD_FOOTER_H, WIZARD_STEPS } from "@/components/apps/billing/create/wizard";

interface WizardFooterProps {
  step: number;
  /** Current step is complete: Next / Send is enabled. */
  valid: boolean;
  /** Send in flight. */
  busy: boolean;
  onBack: () => void;
  onNext: () => void;
}

/** Back (hidden on the first step) and Next; the last step turns Next into Send. */
export default function WizardFooter({ step, valid, busy, onBack, onNext }: WizardFooterProps) {
  const anim = useAnim();
  const lang = useLang();
  const last = step === WIZARD_STEPS.length - 1;

  return (
    <div className="absolute inset-x-0 bottom-0 z-10 flex items-center gap-[calc(var(--u)*10)] px-[calc(var(--u)*12)]" style={{ height: `calc(var(--u) * ${WIZARD_FOOTER_H})`, background: BANK.bg }}>
      <AnimatePresence initial={false}>
        {step > 0 && (
          <motion.div key="back" {...anim.popIn} className="shrink-0">
            <button
              type="button"
              onClick={onBack}
              className="flex h-[calc(var(--u)*42)] cursor-pointer items-center gap-[calc(var(--u)*4)] rounded-full bg-[#222222] pr-[calc(var(--u)*18)] pl-[calc(var(--u)*12)] text-[calc(var(--u)*15)] leading-none font-medium text-white transition duration-150 hover:bg-[#2c2c2c] active:scale-96"
            >
              <ChevronLeft className="size-[calc(var(--u)*18)]" strokeWidth={2.4} />
              {lang("UI_BILLING_BACK")}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
      <GreenButton
        label={lang(last ? "UI_BILLING_SEND" : "UI_BILLING_NEXT")}
        icon={last ? BANK_ICONS.dollar : BANK_ICONS.check}
        disabled={!valid || busy}
        onPress={onNext}
        className="ml-auto w-[calc(var(--u)*220)]"
      />
    </div>
  );
}
