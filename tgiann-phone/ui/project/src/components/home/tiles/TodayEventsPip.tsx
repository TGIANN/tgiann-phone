import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useAppSelector } from "@/app/hooks";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { selectTodayEventCount } from "@/store/calendarSelectors";
import { useNowMinute } from "@/components/home/widgets/calendarModel";

interface TodayEventsPipProps {
  /** Icon edge length in screen units; the pip scales with it. */
  size?: number;
}

const toU = (v: number) => `calc(var(--u) * ${v})`;
const BLUE = "#0a84ff";
const WHITE = "#ffffff";

/** Blue count of today's remaining events on the Calendar icon's bottom-right corner. Pips present on mount do not pop. */
export default function TodayEventsPip({ size = 60 }: TodayEventsPipProps) {
  const now = useNowMinute();
  const count = useAppSelector((s) => selectTodayEventCount(s, now));
  return <AnimatePresence initial={false}>{count > 0 && <Pip key="pip" count={count} size={size} />}</AnimatePresence>;
}

function Pip({ count, size }: { count: number; size: number }) {
  const anim = useAnim();
  const t = useLang();
  const label = count > 9 ? "9+" : String(count);
  const [pop, setPop] = useState({ label, n: 0 });
  if (pop.label !== label) setPop({ label, n: pop.n + 1 });
  const k = size / 60;
  const h = 14 * k;

  return (
    <motion.span className="pointer-events-none absolute z-[5] block" style={{ bottom: toU(-3 * k), right: toU(-4 * k) }} {...anim.homeBadge}>
      <motion.span
        key={pop.n}
        role="img"
        aria-label={t(count === 1 ? "UI_HOME_TODAY_EVENT" : "UI_HOME_TODAY_EVENTS", count)}
        title={t(count === 1 ? "UI_HOME_TODAY_EVENT" : "UI_HOME_TODAY_EVENTS", count)}
        className="flex items-center justify-center rounded-full font-semibold whitespace-nowrap tabular-nums"
        style={{
          background: BLUE,
          color: WHITE,
          height: toU(h),
          minWidth: toU(h),
          padding: `0 ${toU(3.5 * k)}`,
          fontSize: toU(9.5 * k),
          lineHeight: toU(h),
          boxShadow: `0 0 0 ${toU(1.25 * k)} rgba(255,255,255,0.92), 0 ${toU(1 * k)} ${toU(3 * k)} rgba(0,0,0,0.3)`,
        }}
        initial={pop.n === 0 ? false : anim.homeBadgeBump.initial}
        animate={anim.homeBadgeBump.animate}
        transition={anim.homeBadgeBump.transition}
      >
        {label}
      </motion.span>
    </motion.span>
  );
}
