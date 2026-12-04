import { Fragment } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { CreateStep } from "@/store/billingSlice";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import Tooltip from "@/components/Tooltip";
import { BANK } from "@/components/apps/bank/bankIcons";
import { STEP_TITLE_KEY, WIZARD_HEADER_H, WIZARD_STEPS } from "@/components/apps/billing/create/wizard";

/** Progress dots (completed ones jump back), "Step n of 4" and the step title. Solid so the step body scrolls beneath it. */
export default function WizardHeader({ step, onJump }: { step: CreateStep; onJump: (step: CreateStep) => void }) {
  const anim = useAnim();
  const lang = useLang();

  return (
    <div className="absolute inset-x-0 top-0 z-10 flex flex-col gap-[calc(var(--u)*12)] px-[calc(var(--u)*16)] pt-[calc(var(--u)*10)]" style={{ height: `calc(var(--u) * ${WIZARD_HEADER_H})`, background: BANK.bg }}>
      <div className="flex h-[calc(var(--u)*20)] items-center justify-between">
        <div className="flex items-center">
          {WIZARD_STEPS.map((id, i) => {
            const done = i < step;
            const current = i === step;
            return (
              <Fragment key={id}>
                {i > 0 && (
                  <span className="relative mx-[calc(var(--u)*2)] h-[calc(var(--u)*2)] w-[calc(var(--u)*22)] overflow-hidden rounded-full bg-[rgba(255,255,255,0.2)]">
                    <motion.span className="absolute inset-0 rounded-full bg-[#36ff9f]" style={{ originX: 0 }} initial={false} animate={{ scaleX: i <= step ? 1 : 0 }} transition={anim.bankThumb.transition} />
                  </span>
                )}
                <Tooltip label={lang(STEP_TITLE_KEY[id])} side="bottom">
                  <button
                    type="button"
                    disabled={!done}
                    aria-current={current ? "step" : undefined}
                    aria-label={lang(STEP_TITLE_KEY[id])}
                    onClick={() => onJump(i as CreateStep)}
                    className={cn("group flex size-[calc(var(--u)*20)] items-center justify-center rounded-full", done ? "cursor-pointer active:scale-90" : "cursor-default")}
                  >
                    <span
                      className={cn(
                        "size-[calc(var(--u)*8)] rounded-full transition-[background-color,box-shadow] duration-200",
                        current ? "bg-white shadow-[0_0_0_calc(var(--u)*2)_#171717,0_0_0_calc(var(--u)*3.5)_#36ff9f]" : done ? "bg-[rgba(255,255,255,0.6)] group-hover:bg-white" : "bg-[rgba(255,255,255,0.2)]"
                      )}
                    />
                  </button>
                </Tooltip>
              </Fragment>
            );
          })}
        </div>
        <span className="text-[calc(var(--u)*12)] leading-none tabular-nums" style={{ color: BANK.text50 }}>
          {lang("UI_BILLING_STEP_OF", step + 1, WIZARD_STEPS.length)}
        </span>
      </div>
      <div className="relative h-[calc(var(--u)*26)]">
        <AnimatePresence initial={false}>
          <motion.p key={step} {...anim.bankValue} className="absolute inset-x-0 top-0 origin-left truncate text-[calc(var(--u)*22)] leading-[calc(var(--u)*26)] font-bold text-white">
            {lang(STEP_TITLE_KEY[WIZARD_STEPS[step]])}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  );
}
