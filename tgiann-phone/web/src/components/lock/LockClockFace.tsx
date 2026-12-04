import type { CSSProperties, ReactNode } from "react";
import { useClock } from "@/hooks/useClock";
import { CLOCK_FONTS, clockWeight, type LockClock } from "@/lib/lockScreen";
import { clockColorStyle, clockMetrics } from "@/components/lock/clockMetrics";

/** The lock screen clock and date in the active lock screen's style: hours over minutes at the left ("stack") or
 *  one line centered under the date ("center"). */
export default function LockClockFace({ clock, inline }: { clock: LockClock; inline?: ReactNode }) {
  const { hours, minutes, dateLabel } = useClock();
  const m = clockMetrics(clock);
  const face: CSSProperties = {
    fontFamily: CLOCK_FONTS[clock.font].family,
    fontWeight: clockWeight(clock),
    fontSize: `calc(var(--u) * ${m.font})`,
    lineHeight: `calc(var(--u) * ${m.line})`,
    fontVariantNumeric: "tabular-nums",
    ...clockColorStyle(clock),
  };
  const date = (
    <p className="flex items-center gap-[calc(var(--u)*8)] text-[calc(var(--u)*18)] leading-[calc(var(--u)*22)] font-medium text-white">
      <span>{dateLabel}</span>
      {inline}
    </p>
  );

  if (clock.layout === "center")
    return (
      <>
        <div className="absolute inset-x-0 flex justify-center" style={{ top: `calc(var(--u) * ${m.dateTop})` }}>
          {date}
        </div>
        <div className="absolute inset-x-0 origin-top text-center whitespace-nowrap" style={{ top: `calc(var(--u) * ${m.top})`, transform: `scaleY(${clock.size})`, ...face }}>
          {hours}:{minutes}
        </div>
      </>
    );

  return (
    <>
      <div className="absolute left-[calc(var(--u)*16)] text-center" style={{ top: `calc(var(--u) * ${m.top})`, ...face }}>
        {hours}:
        <br />
        {minutes}
      </div>
      <div className="absolute left-[calc(var(--u)*16)]" style={{ top: `calc(var(--u) * ${m.dateTop})` }}>
        {date}
      </div>
    </>
  );
}
