import { AlarmClock, Hourglass, RotateCcw, X } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { clockParts, useClockLocale } from "@/components/apps/clock/clockFormat";
import { repeatRing, snoozeRing, stopRing } from "@/components/apps/clock/clockRing";
import type { ClockRing } from "@/components/apps/clock/clockTypes";
import { PULSE_ORANGE, PULSE_SUBTITLE, PULSE_TITLE, PulseRoundButton } from "@/components/pulse/pulseUi";

const ORANGE_SOFT = "rgba(247,168,21,0.22)";

/** Ringing alarm or finished timer: glyph and what rings on the left, Snooze or Repeat and Stop on the right. */
export default function ClockRingView({ ring }: { ring: ClockRing }) {
  const lang = useLang();
  const loc = useClockLocale();
  const Icon = ring.kind === "alarm" ? AlarmClock : Hourglass;
  let small = lang("UI_CLOCK_TIMER");
  let big = ring.label || lang("UI_CLOCK_TIMER_DONE");
  if (ring.kind === "alarm") {
    const parts = clockParts(ring.hour, ring.minute, loc.hour12, lang);
    small = ring.label || lang("UI_CLOCK_TAB_ALARM");
    big = `${parts.time}${parts.period ? ` ${parts.period}` : ""}`;
  }
  const snooze = ring.kind === "alarm" && ring.snooze;

  return (
    <div className="absolute inset-0 flex items-center gap-[calc(var(--u)*8)] p-[calc(var(--u)*24)]">
      <span className="grid size-[calc(var(--u)*48)] shrink-0 place-items-center rounded-full" style={{ background: PULSE_ORANGE }}>
        <Icon className="size-[calc(var(--u)*24)] text-white" strokeWidth={2.2} />
      </span>
      <div className="min-w-0 flex-1">
        <p className={PULSE_SUBTITLE}>{small}</p>
        <p className={`${PULSE_TITLE} font-semibold tabular-nums`}>{big}</p>
      </div>
      <div className="flex shrink-0 items-center gap-[calc(var(--u)*8)]">
        {snooze && (
          <button
            type="button"
            onClick={snoozeRing}
            className="h-[calc(var(--u)*44)] cursor-pointer rounded-full px-[calc(var(--u)*16)] text-[calc(var(--u)*14)] font-semibold transition duration-150 hover:scale-105 active:scale-95"
            style={{ background: ORANGE_SOFT, color: PULSE_ORANGE }}
          >
            {lang("UI_CLOCK_SNOOZE")}
          </button>
        )}
        {ring.kind === "timer" && (
          <PulseRoundButton label={lang("UI_CLOCK_REPEAT_TIMER")} tone="dark" onPress={repeatRing} style={{ background: ORANGE_SOFT, color: PULSE_ORANGE }}>
            <RotateCcw className="size-[calc(var(--u)*20)]" strokeWidth={2.4} />
          </PulseRoundButton>
        )}
        <PulseRoundButton label={lang("UI_CLOCK_STOP")} tone="dark" onPress={stopRing}>
          <X className="size-[calc(var(--u)*20)]" strokeWidth={2.6} />
        </PulseRoundButton>
      </div>
    </div>
  );
}
