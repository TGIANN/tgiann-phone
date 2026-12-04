import type { UIEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Lock } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { nextCreateStep, prevCreateStep, setCreateStep } from "@/store/billingSlice";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { APP_TOP_INSET, BANK_EMPTY } from "@/components/apps/bank/bankIcons";
import { useDraftSender } from "@/components/apps/billing/useBilling";
import { stepValid, WIZARD_STEPS } from "@/components/apps/billing/create/wizard";
import { useSendInvoice } from "@/components/apps/billing/create/useSendInvoice";
import WizardHeader from "@/components/apps/billing/create/WizardHeader";
import WizardFooter from "@/components/apps/billing/create/WizardFooter";
import RecipientStep from "@/components/apps/billing/create/steps/RecipientStep";
import ItemsStep from "@/components/apps/billing/create/steps/ItemsStep";
import DetailsStep from "@/components/apps/billing/create/steps/DetailsStep";
import ReviewStep from "@/components/apps/billing/create/steps/ReviewStep";
import EmptyState from "@/components/common/EmptyState";

const STEP_COMPONENT = { recipient: RecipientStep, items: ItemsStep, details: DetailsStep, review: ReviewStep };

/** New tab: four-step invoice wizard. Header and footer stay put, steps slide between them and scroll beneath both. */
export default function CreateWizard({ onScroll }: { onScroll: (e: UIEvent<HTMLElement>) => void }) {
  const dispatch = useAppDispatch();
  const anim = useAnim();
  const lang = useLang();
  const hasSenders = useAppSelector((s) => s.billing.senders.length > 0);
  const step = useAppSelector((s) => s.billing.createStep);
  const direction = useAppSelector((s) => s.billing.createDirection);
  const draft = useAppSelector((s) => s.billing.draft);
  const limits = useAppSelector((s) => s.billing.limits);
  const sender = useDraftSender();
  const { busy, send } = useSendInvoice();
  /** Steps scroll plain elements; the app header only reads scrollTop. */
  const stepScroll = (e: UIEvent) => onScroll(e as UIEvent<HTMLElement>);

  if (!hasSenders) {
    return (
      <EmptyState icon={Lock} theme={BANK_EMPTY} size="md" title={lang("UI_BILLING_NO_SENDER")} desc={lang("UI_BILLING_NO_SENDER_DESC")} className="absolute inset-0 justify-center" style={{ paddingTop: `calc(var(--u) * ${APP_TOP_INSET})` }} />
    );
  }

  const id = WIZARD_STEPS[step];
  const Step = STEP_COMPONENT[id];
  const last = step === WIZARD_STEPS.length - 1;

  return (
    <div className="absolute inset-x-0 bottom-0 overflow-hidden" style={{ top: `calc(var(--u) * ${APP_TOP_INSET})` }}>
      <AnimatePresence custom={direction} initial={false}>
        <motion.div key={step} custom={direction} {...anim.setupStep} className="absolute inset-0">
          <Step onScroll={stepScroll} />
        </motion.div>
      </AnimatePresence>
      <WizardHeader step={step} onJump={(target) => dispatch(setCreateStep(target))} />
      <WizardFooter
        step={step}
        valid={stepValid(id, draft, sender, limits)}
        busy={busy}
        onBack={() => dispatch(prevCreateStep())}
        onNext={() => {
          if (last) void send();
          else dispatch(nextCreateStep());
        }}
      />
    </div>
  );
}
