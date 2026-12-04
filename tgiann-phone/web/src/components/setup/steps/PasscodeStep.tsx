import { motion } from "motion/react";
import { LockKeyhole } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setSetupPin } from "@/store/setupSlice";
import { useLang } from "@/hooks/useLang";
import { useAnim } from "@/lib/anim";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import Keypad from "@/components/Keypad";
import { usePageNav } from "@/components/setup/stepContext";
import SetupPage from "@/components/setup/SetupPage";
import { PIN_LENGTH, usePasscodeEntry } from "@/components/setup/passcode/usePasscodeEntry";

export default function PasscodeStep() {
  const dispatch = useAppDispatch();
  const anim = useAnim();
  const t = useSettingsTheme();
  const lang = useLang();
  const { next } = usePageNav();
  const light = useAppSelector((s) => s.settings.theme === "light");
  const pick = (pin: string | null) => {
    dispatch(setSetupPin(pin));
    next();
  };
  const { confirming, filled, wrong, onDigit } = usePasscodeEntry(pick);
  const dot = wrong ? "#ff453a" : t.text;

  return (
    <SetupPage
      icon={LockKeyhole}
      iconBg="#8e8e93"
      title={lang(confirming ? "UI_SETUP_PIN_CONFIRM" : "UI_SETUP_PIN")}
      subtitle={lang(wrong ? "UI_SETUP_PIN_MISMATCH" : confirming ? "UI_SETUP_PIN_CONFIRM_SUB" : "UI_SETUP_PIN_SUB")}
      secondary={{ label: lang("UI_SETUP_PIN_SKIP"), onPress: () => pick(null) }}
    >
      <div className="flex flex-col items-center gap-[calc(var(--u)*30)]">
        <motion.div className="flex gap-[calc(var(--u)*18)]" initial={false} animate={wrong ? anim.setupShake.shake : anim.setupShake.rest}>
          {Array.from({ length: PIN_LENGTH }, (_, i) => (
            <span
              key={i}
              className="size-[calc(var(--u)*13)] rounded-full border-[calc(var(--u)*1.5)] border-solid transition-colors duration-150"
              style={{ borderColor: dot, background: i < filled ? dot : "transparent" }}
            />
          ))}
        </motion.div>
        <div className="w-[calc(var(--u)*240)]" style={{ filter: light ? "invert(1)" : undefined }}>
          <Keypad onDigit={onDigit} small />
        </div>
      </div>
    </SetupPage>
  );
}
