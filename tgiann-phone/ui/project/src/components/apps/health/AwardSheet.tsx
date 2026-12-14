import { useState } from "react";
import { motion } from "motion/react";
import { useLang } from "@/hooks/useLang";
import { useAnim } from "@/lib/anim";
import Sheet from "@/components/Sheet";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { useCalendarLocale } from "@/components/home/widgets/calendarModel";
import Medal from "@/components/apps/health/Medal";
import type { AwardDef, AwardState } from "@/components/apps/health/healthAwards";

/** One award up close: the big medal turning in, its name, what earns it and when it was earned. */
export default function AwardSheet({ award, state, onClose }: { award: AwardDef | null; state?: AwardState; onClose: () => void }) {
  const lang = useLang();
  const anim = useAnim();
  const t = useSettingsTheme();
  const { locale } = useCalendarLocale();
  // The last award stays drawn while the sheet slides away
  const [shown, setShown] = useState(award);
  if (award && award !== shown) setShown(award);
  const date = (ms: number) => new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" }).format(ms);

  return (
    <Sheet open={award !== null} onClose={onClose} height={520} zClass="z-40">
      {shown && (
        <div className="flex flex-col items-center gap-[calc(var(--u)*14)] px-[calc(var(--u)*28)] pt-[calc(var(--u)*44)] text-center">
          <motion.span
            key={shown.id}
            initial={{ transform: "perspective(600px) rotateY(-160deg) scale(0.7)", opacity: 0 }}
            animate={{ transform: "perspective(600px) rotateY(0deg) scale(1)", opacity: 1 }}
            transition={{ duration: anim.dur(0.7), ease: [0.22, 1, 0.36, 1] }}
            className="flex"
          >
            <Medal key={shown.id} award={shown} earned={!!state} size={190} />
          </motion.span>
          <span className="text-[calc(var(--u)*24)] leading-[calc(var(--u)*29)] font-bold" style={{ color: t.text }}>
            {lang(`UI_HEALTH_AWARD_${shown.id.toUpperCase()}`)}
          </span>
          <span className="text-[calc(var(--u)*15)] leading-[calc(var(--u)*21)]" style={{ color: t.muted }}>
            {lang(`UI_HEALTH_AWARD_${shown.id.toUpperCase()}_DESC`)}
          </span>
          <span className="rounded-full px-[calc(var(--u)*14)] py-[calc(var(--u)*7)] text-[calc(var(--u)*13)] font-semibold" style={{ background: t.bg, color: state ? t.text : t.muted }}>
            {state
              ? state.count > 1
                ? lang("UI_HEALTH_AWARD_EARNED_TIMES", state.count, date(state.last))
                : lang("UI_HEALTH_AWARD_EARNED_ON", date(state.first))
              : lang("UI_HEALTH_AWARD_LOCKED")}
          </span>
        </div>
      )}
    </Sheet>
  );
}
