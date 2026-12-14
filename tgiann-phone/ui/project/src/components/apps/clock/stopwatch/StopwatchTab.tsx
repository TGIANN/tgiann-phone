import { useLayoutEffect, useRef } from "react";
import { Flag, Pause, Play, RotateCcw } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import Dial from "@/components/apps/clock/common/Dial";
import { setDialArc } from "@/components/apps/clock/common/dialArc";
import { writeFixedDigits } from "@/components/apps/clock/common/digitCells";
import { Fab, FAB_BOTTOM, RoundButton } from "@/components/apps/clock/common/ClockControls";
import { useFrameTicker } from "@/components/apps/clock/common/useFrameTicker";
import { formatStopwatch } from "@/components/apps/clock/clockFormat";
import { getClock, useClockStore } from "@/components/apps/clock/clockStore";
import { lapStopwatch, pauseStopwatch, resetStopwatch, startStopwatch, stopwatchElapsed } from "@/components/apps/clock/clockActions";
import LapList from "@/components/apps/clock/stopwatch/LapList";
import type { ClockTheme } from "@/components/apps/clock/clockTheme";

/** With laps the dial rises to make room for the list. */
const LAP_LIFT = 80;
const ICON = "size-[calc(var(--u)*20)]";

/** Stopwatch: centisecond readout on the dial (the arc sweeps once a minute), lap / start-pause / reset, laps under it. */
export default function StopwatchTab({ t }: { t: ClockTheme }) {
  const lang = useLang();
  const sw = useClockStore((s) => s.stopwatch);
  const running = sw?.status === "running";
  const laps = sw?.laps ?? [];
  const timeRef = useRef<HTMLSpanElement>(null);
  const lapRef = useRef<HTMLSpanElement>(null);
  const arcRef = useRef<SVGCircleElement>(null);

  const paint = (now: number) => {
    const current = getClock().stopwatch;
    const elapsed = stopwatchElapsed(current, now);
    writeFixedDigits(timeRef.current, formatStopwatch(elapsed));
    writeFixedDigits(lapRef.current, formatStopwatch(elapsed - (current?.laps ?? []).reduce((sum, lap) => sum + lap, 0)));
    setDialArc(arcRef, (elapsed % 60000) / 60000);
  };
  useFrameTicker(running, paint);
  // Paused, reset or lapped: one repaint for the new state
  useLayoutEffect(() => paint(Date.now()), [sw]);

  const hasLaps = laps.length > 0;

  return (
    <>
      <div
        className="absolute left-1/2 top-[calc(var(--u)*201)] transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]"
        style={{ transform: `translateX(-50%) translateY(calc(var(--u) * ${hasLaps ? -LAP_LIFT : 0}))` }}
      >
        <Dial t={t} arcRef={arcRef}>
          <span ref={timeRef} className="text-[calc(var(--u)*48)] leading-[calc(var(--u)*58)] font-light tabular-nums" style={{ color: t.text }} />
        </Dial>
      </div>
      {hasLaps && <LapList laps={laps} t={t} currentRef={lapRef} className="absolute inset-x-[calc(var(--u)*22)] top-[calc(var(--u)*438)] bottom-[calc(var(--u)*184)]" />}
      <div className="absolute inset-x-0 flex items-center justify-center gap-[calc(var(--u)*20)]" style={{ bottom: `calc(var(--u) * ${FAB_BOTTOM})` }}>
        <RoundButton label={lang("UI_CLOCK_LAP_ACTION")} onPress={lapStopwatch} t={t} disabled={!running}>
          <Flag className={ICON} strokeWidth={2} fill="currentColor" />
        </RoundButton>
        <Fab label={lang(running ? "UI_CLOCK_PAUSE" : "UI_CLOCK_START")} onPress={running ? pauseStopwatch : startStopwatch} t={t} floating={false}>
          {running ? <Pause className="size-[calc(var(--u)*28)]" strokeWidth={0} fill="currentColor" /> : <Play className="ml-[calc(var(--u)*4)] size-[calc(var(--u)*28)]" strokeWidth={0} fill="currentColor" />}
        </Fab>
        <RoundButton label={lang("UI_CLOCK_RESET")} onPress={resetStopwatch} t={t} disabled={running || !sw}>
          <RotateCcw className={ICON} strokeWidth={2.2} />
        </RoundButton>
      </div>
    </>
  );
}
