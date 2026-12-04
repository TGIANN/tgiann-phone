import { AnimatePresence, motion } from "motion/react";
import { useAppSelector } from "@/app/hooks";
import type { SetupStepId } from "@/store/setupSlice";
import { useAnim } from "@/lib/anim";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { SetupStepContext } from "@/components/setup/stepContext";
import HelloStep from "@/components/setup/steps/HelloStep";
import AppearanceStep from "@/components/setup/steps/AppearanceStep";
import AccountStep from "@/components/setup/steps/AccountStep";
import NumberStep from "@/components/setup/steps/NumberStep";
import PasscodeStep from "@/components/setup/steps/PasscodeStep";
import TgiFaceStep from "@/components/setup/steps/TgiFaceStep";
import TgiAvatarStep from "@/components/setup/steps/TgiAvatarStep";
import PetStep from "@/components/setup/steps/PetStep";
import WallpaperStep from "@/components/setup/steps/WallpaperStep";
import PreferencesStep from "@/components/setup/steps/PreferencesStep";
import FinishStep from "@/components/setup/steps/FinishStep";

const STEP_COMPONENTS: Record<SetupStepId, () => React.ReactNode> = {
  hello: HelloStep,
  appearance: AppearanceStep,
  account: AccountStep,
  number: NumberStep,
  passcode: PasscodeStep,
  tgiface: TgiFaceStep,
  tgiAvatar: TgiAvatarStep,
  pet: PetStep,
  wallpaper: WallpaperStep,
  preferences: PreferencesStep,
  finish: FinishStep,
};

/** Setup Assistant: one page per step, pushed and popped like a navigation stack. */
export default function SetupFlow() {
  const anim = useAnim();
  const t = useSettingsTheme();
  const step = useAppSelector((s) => s.setup.step);
  const direction = useAppSelector((s) => s.setup.direction);
  const StepComponent = STEP_COMPONENTS[step];

  return (
    <div className="absolute inset-0 overflow-hidden transition-colors duration-300" style={{ background: t.bg }}>
      <AnimatePresence custom={direction} initial={false}>
        <motion.div
          key={step}
          custom={direction}
          {...anim.setupPage}
          className="absolute inset-0 shadow-[calc(var(--u)*-6)_0_calc(var(--u)*24)_rgba(0,0,0,0.14)] transition-colors duration-300"
          style={{ background: t.bg }}
        >
          <SetupStepContext.Provider value={step}>
            <StepComponent />
          </SetupStepContext.Provider>
          <motion.div aria-hidden custom={direction} {...anim.setupPageDim} className="pointer-events-none absolute inset-0 bg-black opacity-0" />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
