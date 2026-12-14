import { useLang } from "@/hooks/useLang";
import Sheet, { SHEET_TITLE_H } from "@/components/Sheet";
import SoundPicker from "@/components/apps/clock/common/SoundPicker";
import { openClockSheet, useClockStore } from "@/components/apps/clock/clockStore";
import { setTimerSound } from "@/components/apps/clock/clockActions";
import type { ClockTheme } from "@/components/apps/clock/clockTheme";

/** "When Timer Ends": the tone a finished timer rings with. */
export default function TimerSoundSheet({ t }: { t: ClockTheme }) {
  const lang = useLang();
  const open = useClockStore((s) => s.sheet?.kind === "timerSound");
  const sound = useClockStore((s) => s.prefs.timerSound);

  return (
    <Sheet open={open} onClose={() => openClockSheet(null)} title={lang("UI_CLOCK_MENU_TIMER_SOUND")} theme="clock" background={t.sheet}>
      <div className="flex flex-col gap-[calc(var(--u)*12)] px-[calc(var(--u)*18)] pb-[calc(var(--u)*32)]" style={{ paddingTop: `calc(var(--u) * ${SHEET_TITLE_H})` }}>
        <p className="text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ color: t.muted }}>
          {lang("UI_CLOCK_TIMER_SOUND_HINT")}
        </p>
        <SoundPicker value={sound} onChange={setTimerSound} t={t} />
      </div>
    </Sheet>
  );
}
