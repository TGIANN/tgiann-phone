import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useLang } from "@/hooks/useLang";
import { useAnim } from "@/lib/anim";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { usePageNav } from "@/components/setup/stepContext";
import { PrimaryButton } from "@/components/setup/SetupButton";
import { usePhoneParked } from "@/components/phoneParked";

const GREETING_MS = 2200;

export default function HelloStep() {
  const anim = useAnim();
  const t = useSettingsTheme();
  const lang = useLang();
  const { next } = usePageNav();
  const parked = usePhoneParked();
  const greetings = lang("UI_SETUP_GREETINGS").split("|").filter(Boolean);
  const [index, setIndex] = useState(0);
  const word = greetings[index % greetings.length] ?? "";

  useEffect(() => {
    if (parked) return;
    const id = setInterval(() => setIndex((i) => i + 1), GREETING_MS);
    return () => clearInterval(id);
  }, [parked]);

  return (
    <div className="flex size-full flex-col items-center">
      <div className="relative mt-[calc(var(--u)*300)] h-[calc(var(--u)*80)] w-full">
        <AnimatePresence initial={false}>
          <motion.span
            key={index}
            {...anim.setupGreeting}
            className="absolute inset-0 flex items-center justify-center text-[calc(var(--u)*64)] leading-none font-light tracking-[calc(var(--u)*-1)]"
            style={{ color: t.text }}
          >
            {word}
          </motion.span>
        </AnimatePresence>
      </div>
      <div className="mt-auto flex w-full flex-col items-center gap-[calc(var(--u)*18)] px-[calc(var(--u)*24)] pb-[calc(var(--u)*30)]">
        <p
          className="text-[calc(var(--u)*15)] leading-[calc(var(--u)*21)]"
          style={{ color: t.muted }}
        >
          {lang("UI_SETUP_WELCOME_SUB")}
        </p>
        <PrimaryButton label={lang("UI_SETUP_GET_STARTED")} onPress={next} />
      </div>
    </div>
  );
}
