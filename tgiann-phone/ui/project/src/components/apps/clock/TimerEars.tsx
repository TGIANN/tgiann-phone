import { useState } from "react";
import { Hourglass } from "lucide-react";
import { useWhilePhoneOut } from "@/hooks/useClock";
import { u } from "@/components/pulseGeometry";
import { formatCountdown } from "@/components/apps/clock/clockFormat";
import { getClock } from "@/components/apps/clock/clockStore";
import { timerLeft } from "@/components/apps/clock/clockActions";
import FixedDigits from "@/components/apps/clock/common/FixedDigits";

const GLYPH = 22;
const ORANGE = "#f7a815";

const leftText = () => {
  const timer = getClock().timer;
  return timer ? formatCountdown(timerLeft(timer)).replace(/^00:/, "") : "";
};

/** Compact Pulse Activity of a running timer: hourglass on the left, countdown on the right. */
export default function TimerEars() {
  const [text, setText] = useState(leftText);
  useWhilePhoneOut(() => setText(leftText()));
  const paused = getClock().timer?.status === "paused";

  return (
    <>
      <span className="flex shrink-0 items-center justify-center rounded-full" style={{ width: u(GLYPH), height: u(GLYPH), background: "#5a3c07" }}>
        <Hourglass className="w-[calc(var(--u)*12)]" strokeWidth={2.6} style={{ color: ORANGE }} />
      </span>
      <span className="text-[calc(var(--u)*14)] font-semibold tabular-nums" style={{ color: ORANGE, opacity: paused ? 0.6 : 1 }}>
        <FixedDigits text={text} />
      </span>
    </>
  );
}
