import { useMemo, type RefObject } from "react";
import { useLang } from "@/hooks/useLang";
import VirtualList from "@/components/VirtualList";
import { formatStopwatch } from "@/components/apps/clock/clockFormat";
import type { ClockTheme } from "@/components/apps/clock/clockTheme";

interface LapListProps {
  laps: number[];
  t: ClockTheme;
  /** Readout of the lap now running (written every frame by the tab). */
  currentRef: RefObject<HTMLSpanElement | null>;
  className?: string;
}

interface LapRow {
  n: number;
  ms: number;
}

const ROW = "flex h-[calc(var(--u)*44)] items-center justify-between border-b px-[calc(var(--u)*6)] text-[calc(var(--u)*16)] tabular-nums";

/** Laps newest first under the running one; with two or more laps the fastest is green and the slowest red. */
export default function LapList({ laps, t, currentRef, className }: LapListProps) {
  const lang = useLang();
  const rows = useMemo(() => laps.map((ms, i) => ({ n: i + 1, ms })).reverse(), [laps]);
  const [best, worst] = useMemo(() => (laps.length < 2 ? [-1, -1] : [Math.min(...laps), Math.max(...laps)]), [laps]);

  const color = (ms: number) => (ms === best ? t.good : ms === worst ? t.danger : t.text);

  return (
    <div className={className}>
      <div className={ROW} style={{ borderColor: t.divider, color: t.text }}>
        <span>{lang("UI_CLOCK_LAP", laps.length + 1)}</span>
        <span ref={currentRef} />
      </div>
      <VirtualList<LapRow>
        items={rows}
        estimateSize={44}
        paddingEnd={8}
        getItemKey={(r) => r.n}
        renderItem={(r) => (
          <div className={ROW} style={{ borderColor: t.divider, color: color(r.ms) }}>
            <span>{lang("UI_CLOCK_LAP", r.n)}</span>
            <span>{formatStopwatch(r.ms)}</span>
          </div>
        )}
        className="absolute inset-x-0 top-[calc(var(--u)*44)] bottom-0"
      />
    </div>
  );
}
