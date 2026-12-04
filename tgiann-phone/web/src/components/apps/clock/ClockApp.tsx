import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useAnim } from "@/lib/anim";
import { useHomeEscape } from "@/components/home/useHomeEscape";
import { applyClockState, getClock, openClockSheet, setClock, useClockStore } from "@/components/apps/clock/clockStore";
import { clockApi } from "@/components/apps/clock/clockApi";
import { useClockTheme } from "@/components/apps/clock/clockTheme";
import ClockMenu from "@/components/apps/clock/ClockMenu";
import ClockTabBar from "@/components/apps/clock/ClockTabBar";
import AlarmTab from "@/components/apps/clock/alarm/AlarmTab";
import AlarmSheet from "@/components/apps/clock/alarm/AlarmSheet";
import WorldTab from "@/components/apps/clock/world/WorldTab";
import CitySheet from "@/components/apps/clock/world/CitySheet";
import StopwatchTab from "@/components/apps/clock/stopwatch/StopwatchTab";
import TimerTab from "@/components/apps/clock/timer/TimerTab";
import PresetSheet from "@/components/apps/clock/timer/PresetSheet";
import TimerSoundSheet from "@/components/apps/clock/timer/TimerSoundSheet";

const TAB_SCREENS = { alarm: AlarmTab, world: WorldTab, stopwatch: StopwatchTab, timer: TimerTab };

/** Clock: alarms, world clock, stopwatch and timers behind an icon tab bar (the ringing itself lives in clockScheduler / the pulse). */
export default function ClockApp() {
  const t = useClockTheme();
  const anim = useAnim();
  const tab = useClockStore((s) => s.tab);
  const Screen = TAB_SCREENS[tab];

  useEffect(() => {
    if (getClock().loaded) return;
    void clockApi.get().then((state) => {
      if (state && !getClock().loaded) applyClockState(state);
    });
    return () => setClock({ editing: false, sheet: null });
  }, []);

  useHomeEscape(() => {
    const s = getClock();
    if (s.sheet) openClockSheet(null);
    else if (s.editing) setClock({ editing: false });
    else return false;
    return true;
  });

  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: t.bg }}>
      <AnimatePresence initial={false}>
        <motion.div key={tab} {...anim.clockTab} className="absolute inset-0">
          <Screen t={t} />
        </motion.div>
      </AnimatePresence>
      <ClockMenu t={t} />
      <ClockTabBar t={t} />
      <AlarmSheet t={t} />
      <CitySheet t={t} />
      <PresetSheet t={t} />
      <TimerSoundSheet t={t} />
    </div>
  );
}
