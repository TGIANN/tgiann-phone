import { useLayoutEffect, useRef } from "react";
import { Bell, Pause, Play, X } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import Dial from "@/components/apps/clock/common/Dial";
import { setDialArc } from "@/components/apps/clock/common/dialArc";
import { writeFixedDigits } from "@/components/apps/clock/common/digitCells";
import { Fab, FAB_BOTTOM, RoundButton } from "@/components/apps/clock/common/ClockControls";
import { useFrameTicker } from "@/components/apps/clock/common/useFrameTicker";
import { clockParts, formatCountdown, useClockLocale } from "@/components/apps/clock/clockFormat";
import { getClock } from "@/components/apps/clock/clockStore";
import { cancelTimer, extendTimer, pauseTimer, resumeTimer, timerLeft } from "@/components/apps/clock/clockActions";
import type { ClockTheme } from "@/components/apps/clock/clockTheme";
import type { ClockTimer } from "@/components/apps/clock/clockTypes";

const MINUTE_MS = 60000;
const ICON = "size-[calc(var(--u)*20)]";

/** Running / paused timer: countdown on the dial (the arc drains with it), when it ends under it; cancel, pause-resume, +1 min. */
export default function TimerRunning({ timer, t }: { timer: ClockTimer; t: ClockTheme }) {
  const lang = useLang();
  const loc = useClockLocale();
  const textRef = useRef<HTMLSpanElement>(null);
  const arcRef = useRef<SVGCircleElement>(null);
  const running = timer.status === "running";

  const paint = (now: number) => {
    const current = getClock().timer;
    if (!current) return;
    const left = timerLeft(current, now);
    writeFixedDigits(textRef.current, formatCountdown(left));
    setDialArc(arcRef, left / current.duration);
  };
  useFrameTicker(running, paint);
  useLayoutEffect(() => paint(Date.now()), [timer]);

  let ends = lang("UI_CLOCK_PAUSED");
  if (running && timer.endsAt !== undefined) {
    const at = new Date(timer.endsAt);
    const parts = clockParts(at.getHours(), at.getMinutes(), loc.hour12, lang);
    ends = `${parts.time}${parts.period ? ` ${parts.period}` : ""}`;
  }

  return (
    <>
      <div className="absolute left-1/2 top-[calc(var(--u)*170)]" style={{ transform: "translateX(-50%)" }}>
        <Dial t={t} arcRef={arcRef}>
          {timer.label && (
            <span className="max-w-[calc(var(--u)*200)] truncate text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)]" style={{ color: t.muted }}>
              {timer.label}
            </span>
          )}
          <span ref={textRef} className="text-[calc(var(--u)*48)] leading-[calc(var(--u)*58)] font-light tabular-nums" style={{ color: t.text }} />
          <span className="flex items-center gap-[calc(var(--u)*5)] text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]" style={{ color: running ? t.faint : t.accent }}>
            {running && <Bell className="size-[calc(var(--u)*13)]" strokeWidth={2.2} fill="currentColor" />}
            {ends}
          </span>
        </Dial>
      </div>
      <div className="absolute inset-x-0 flex items-center justify-center gap-[calc(var(--u)*20)]" style={{ bottom: `calc(var(--u) * ${FAB_BOTTOM})` }}>
        <RoundButton label={lang("UI_CLOCK_CANCEL_TIMER")} onPress={cancelTimer} t={t}>
          <X className={ICON} strokeWidth={2.4} />
        </RoundButton>
        <Fab label={lang(running ? "UI_CLOCK_PAUSE" : "UI_CLOCK_RESUME")} onPress={running ? pauseTimer : resumeTimer} t={t} floating={false}>
          {running ? <Pause className="size-[calc(var(--u)*28)]" strokeWidth={0} fill="currentColor" /> : <Play className="ml-[calc(var(--u)*4)] size-[calc(var(--u)*28)]" strokeWidth={0} fill="currentColor" />}
        </Fab>
        <RoundButton label={lang("UI_CLOCK_ADD_MINUTE")} onPress={() => extendTimer(MINUTE_MS)} t={t}>
          <span className="text-[calc(var(--u)*13)] font-semibold">+1</span>
        </RoundButton>
      </div>
    </>
  );
}
