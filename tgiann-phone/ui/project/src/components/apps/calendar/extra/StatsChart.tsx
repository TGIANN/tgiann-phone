import { useState } from "react";
import { motion } from "motion/react";
import { useLang } from "@/hooks/useLang";
import { useAnim } from "@/lib/anim";
import { alpha } from "@/components/apps/calendar/calendarTheme";
import { formatShortDate } from "@/components/apps/calendar/calendarFormat";
import { useExtraTheme } from "@/components/apps/calendar/extra/extraTheme";
import type { EventStatsPayload } from "@/components/apps/calendar/extra/statsTypes";

const PLOT_H = 120;

/** 30 day activity as bars rising from the baseline (one transform on the whole plot); hovering a day names it in the header. */
export default function StatsChart({ data }: { data: EventStatsPayload }) {
  const t = useExtraTheme();
  const lang = useLang();
  const anim = useAnim();
  const [hover, setHover] = useState<number | null>(null);
  const daily = data.daily;
  const max = Math.max(4, ...daily.map((d) => d.count));
  const total = daily.reduce((sum, d) => sum + d.count, 0);
  const hovered = hover === null ? null : daily[hover];
  const label = (i: number) => (daily[i] ? formatShortDate(daily[i].t * 1000) : "");

  return (
    <div className="flex flex-col gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*16)] p-[calc(var(--u)*14)]" style={{ background: t.card, boxShadow: t.cardShadow }}>
      <div className="flex items-baseline justify-between gap-[calc(var(--u)*8)]">
        <p className="truncate text-[calc(var(--u)*14)] leading-[calc(var(--u)*18)] font-semibold" style={{ color: t.text }}>
          {lang("UI_CAL_STATS_ACTIVITY")}
        </p>
        <p className="shrink-0 text-[calc(var(--u)*13)] leading-[calc(var(--u)*16)] tabular-nums" style={{ color: hovered ? t.accent : t.muted }}>
          {hovered ? lang("UI_CAL_STATS_DAY_COUNT", formatShortDate(hovered.t * 1000), hovered.count) : lang("UI_CAL_STATS_EVENTS", total)}
        </p>
      </div>
      <div className="flex gap-[calc(var(--u)*8)]">
        <div className="flex shrink-0 flex-col justify-between text-right text-[calc(var(--u)*11)] leading-none tabular-nums" style={{ color: t.faint, height: `calc(var(--u) * ${PLOT_H})` }}>
          <span>{max}</span>
          <span>{Math.round(max / 2)}</span>
          <span>0</span>
        </div>
        <div className="relative min-w-0 flex-1 overflow-hidden" style={{ height: `calc(var(--u) * ${PLOT_H})` }} onPointerLeave={() => setHover(null)}>
          {[0, 50, 100].map((top) => (
            <span key={top} aria-hidden className="absolute inset-x-0 h-px" style={{ top: `${top}%`, background: t.divider, marginTop: top === 100 ? "-1px" : undefined }} />
          ))}
          <motion.div key={daily.length ? daily[0].t : 0} initial={anim.sheetUp.initial} animate={anim.sheetUp.animate} transition={anim.sheetUp.transition} className="absolute inset-0 flex items-end gap-[calc(var(--u)*2)]">
            {daily.map((d, i) => (
              <div key={d.t} className="flex h-full flex-1 items-end" onPointerEnter={() => setHover(i)}>
                <span
                  className="w-full rounded-t-[calc(var(--u)*3)] transition-colors duration-150"
                  style={{
                    height: d.count ? `${(d.count / max) * 100}%` : "calc(var(--u) * 2)",
                    background: d.count === 0 ? t.raised : hover === null || hover === i ? t.accent : alpha(t.accent, 0.4),
                  }}
                />
              </div>
            ))}
          </motion.div>
        </div>
      </div>
      <div className="flex justify-between pl-[calc(var(--u)*24)] text-[calc(var(--u)*11)] leading-none" style={{ color: t.faint }}>
        <span>{label(0)}</span>
        <span>{label(Math.floor(daily.length / 2))}</span>
        <span>{label(daily.length - 1)}</span>
      </div>
    </div>
  );
}
