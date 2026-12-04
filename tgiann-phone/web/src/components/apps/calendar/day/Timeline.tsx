import { useLayoutEffect, useRef } from "react";
import { motion } from "motion/react";
import { useAnim } from "@/lib/anim";
import { ScrollEdgeHeader } from "@/components/ScrollEdge";
import { useScrollEdge } from "@/components/useScrollEdge";
import { uPx } from "@/lib/phoneUnits";
import { useCalendarTheme } from "@/components/apps/calendar/calendarTheme";
import { HOUR_H, minutesToU, type TimelineBlock } from "@/components/apps/calendar/day/timelineLayout";
import TimelineBlockView from "@/components/apps/calendar/day/TimelineBlockView";
import { formatTime } from "@/components/apps/calendar/calendarFormat";

const GRID_X = 91.5;
const EDGE_H = 40;
const HOURS = Array.from({ length: 25 }, (_, h) => h);

interface TimelineProps {
  day: number;
  blocks: TimelineBlock[];
  /** Minutes since midnight when the day is today, else null. */
  nowMin: number | null;
}

/** Hourly canvas 00:00-24:00 (Figma 249:1599): hour labels, grid line, event blocks side by side, current time line. */
export default function Timeline({ day, blocks, nowMin }: TimelineProps) {
  const t = useCalendarTheme();
  const anim = useAnim();
  const scrollRef = useRef<HTMLDivElement>(null);
  const edge = useScrollEdge();
  const next = nowMin === null ? blocks[0] : blocks.find((b) => b.to >= nowMin);
  const firstFrom = next?.from ?? null;
  const height = minutesToU(24 * 60) + 96;

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const target = firstFrom !== null ? minutesToU(firstFrom) - HOUR_H / 2 : nowMin !== null ? minutesToU(nowMin) - HOUR_H : minutesToU(8 * 60);
    el.scrollTop = Math.max(0, target * uPx());
    // Only when the day changes: the current time ticking must not yank the scroll position
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day]);

  return (
    <div className="relative min-h-0 flex-1">
      <ScrollEdgeHeader dimRef={edge.dimRef} titleRef={edge.titleRef} bg={t.bg} color={t.text} height={EDGE_H} />
      <div ref={scrollRef} onScroll={edge.onScroll} className="ph-scroll absolute inset-0 overflow-y-auto">
        <div className="relative w-full" style={{ height: `calc(var(--u) * ${height})` }}>
          <div className="absolute top-0 bottom-0 w-px" style={{ left: `calc(var(--u) * ${GRID_X})`, background: t.gridLine }} />
          <div className="absolute top-0 right-0 h-px" style={{ left: `calc(var(--u) * ${GRID_X})`, background: t.gridLine }} />
          {HOURS.map((h) => (
            <p
              key={h}
              className="absolute left-[calc(var(--u)*16)] w-[calc(var(--u)*61)] text-center text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] font-medium whitespace-nowrap tabular-nums"
              style={{ top: `calc(var(--u) * ${minutesToU(h * 60)})`, color: t.text }}
            >
              {formatTime(day + h * 3_600_000)}
            </p>
          ))}
          <motion.div key={day} {...anim.calDaySwap} className="absolute inset-0">
            {blocks.map((b) => (
              <TimelineBlockView key={b.event.key} block={b} left={GRID_X + 0.5} />
            ))}
          </motion.div>
          {nowMin !== null && (
            <div className="pointer-events-none absolute right-0 flex items-center" style={{ top: `calc(var(--u) * ${minutesToU(nowMin) - 4})`, left: `calc(var(--u) * ${GRID_X - 4})` }}>
              <span className="size-[calc(var(--u)*8)] shrink-0 rounded-full" style={{ background: t.now }} />
              <span className="h-[calc(var(--u)*2)] flex-1" style={{ background: t.now }} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
