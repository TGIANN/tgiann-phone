import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { useAppDispatch } from "@/app/hooks";
import { openApp } from "@/store/phoneSlice";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { useWhilePhoneOut } from "@/hooks/useClock";
import { cn } from "@/lib/utils";
import Tooltip from "@/components/Tooltip";
import { formatCountdown } from "@/components/apps/clock/clockFormat";
import { getClock, setClockTab, useClockStore } from "@/components/apps/clock/clockStore";
import { cancelTimer, pauseTimer, resumeTimer, timerLeft } from "@/components/apps/clock/clockActions";

const AMBER = "#fdb000";
const ORANGE = "#f7a815";
const ROUND =
  "grid size-[calc(var(--u)*40)] shrink-0 cursor-pointer place-items-center rounded-full transition duration-150 hover:scale-105 active:scale-92";

const leftText = () => {
  const timer = getClock().timer;
  return timer ? formatCountdown(timerLeft(timer)).replace(/^00:/, "") : "";
};

function RollingTime({ text }: { text: string }) {
  const anim = useAnim();
  const chars = Array.from(text);
  return (
    <span className="relative inline-flex overflow-hidden whitespace-nowrap">
      <AnimatePresence initial={false} mode="popLayout">
        {chars.map((char, i) => (
          <motion.span
            key={`${chars.length - i}-${char}`}
            {...anim.pulseDigit}
            className="inline-block text-center tabular-nums"
            style={{ width: /\d/.test(char) ? "0.6em" : "0.3em" }}
          >
            {char}
          </motion.span>
        ))}
      </AnimatePresence>
    </span>
  );
}

/** Running timer opened from the ears: pause / resume, cancel, and the countdown rolling digit by digit. */
export default function TimerExpanded() {
  const dispatch = useAppDispatch();
  const anim = useAnim();
  const lang = useLang();
  const paused = useClockStore((s) => s.timer?.status === "paused");
  const label = useClockStore((s) => (s.timer ? s.timer.label : ""));
  const [text, setText] = useState(leftText);
  useWhilePhoneOut(() => setText(leftText()));

  const openTimer = () => {
    setClockTab("timer");
    dispatch(openApp("clock"));
  };

  return (
    <div className="absolute inset-0 flex items-center gap-[calc(var(--u)*8)] py-[calc(var(--u)*12)] pr-[calc(var(--u)*20)] pl-[calc(var(--u)*14)]">
      <Tooltip label={lang(paused ? "UI_CLOCK_RESUME" : "UI_CLOCK_PAUSE")} side="bottom">
        <button
          type="button"
          aria-label={lang(paused ? "UI_CLOCK_RESUME" : "UI_CLOCK_PAUSE")}
          onClick={(e) => {
            e.stopPropagation();
            if (paused) resumeTimer();
            else pauseTimer();
          }}
          className={cn(ROUND, "bg-[#5a3c07] hover:bg-[#694608]")}
        >
          <AnimatePresence initial={false} mode="wait">
            {paused ? (
              <motion.svg key="play" {...anim.pulseGlyphSwap} viewBox="0 0 12 14" className="size-[calc(var(--u)*16)]" style={{ fill: AMBER }}>
                <path d="M0.9375 13.2422C1.25 13.2422 1.51562 13.1172 1.82812 12.9375L10.9375 7.67188C11.5859 7.28906 11.8125 7.03906 11.8125 6.625C11.8125 6.21094 11.5859 5.96094 10.9375 5.58594L1.82812 0.3125C1.51562 0.132812 1.25 0.015625 0.9375 0.015625C0.359375 0.015625 0 0.453125 0 1.13281V12.1172C0 12.7969 0.359375 13.2422 0.9375 13.2422Z" />
              </motion.svg>
            ) : (
              <motion.svg key="pause" {...anim.pulseGlyphSwap} viewBox="0 0 10 13" className="size-[calc(var(--u)*16)]" style={{ fill: AMBER }}>
                <path d="M1.03906 12.7266H2.82031C3.5 12.7266 3.85938 12.3672 3.85938 11.6797V1.03906C3.85938 0.328125 3.5 0 2.82031 0H1.03906C0.359375 0 0 0.359375 0 1.03906V11.6797C0 12.3672 0.359375 12.7266 1.03906 12.7266ZM6.71875 12.7266H8.49219C9.17969 12.7266 9.53125 12.3672 9.53125 11.6797V1.03906C9.53125 0.328125 9.17969 0 8.49219 0H6.71875C6.03125 0 5.67188 0.359375 5.67188 1.03906V11.6797C5.67188 12.3672 6.03125 12.7266 6.71875 12.7266Z" />
              </motion.svg>
            )}
          </AnimatePresence>
        </button>
      </Tooltip>
      <Tooltip label={lang("UI_CLOCK_CANCEL_TIMER")} side="bottom">
        <button
          type="button"
          aria-label={lang("UI_CLOCK_CANCEL_TIMER")}
          onClick={(e) => {
            e.stopPropagation();
            cancelTimer();
          }}
          className={cn(ROUND, "bg-[#3c3d3c] text-white hover:bg-[#4a4b4a]")}
        >
          <X className="size-[calc(var(--u)*22)]" strokeWidth={2} />
        </button>
      </Tooltip>
      <div className="ml-auto flex min-w-0 cursor-pointer items-baseline gap-[calc(var(--u)*6)]" style={{ color: ORANGE, opacity: paused ? 0.6 : 1 }} onClick={openTimer}>
        <span className="truncate text-[calc(var(--u)*14)] leading-none font-medium">{label || lang("UI_CLOCK_TIMER")}</span>
        <span className="text-[calc(var(--u)*28)] leading-none font-light">
          <RollingTime text={text} />
        </span>
      </div>
    </div>
  );
}
