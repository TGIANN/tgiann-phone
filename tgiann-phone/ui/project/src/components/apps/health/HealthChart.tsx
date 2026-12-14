import { useState } from "react";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { GrowBar } from "@/components/apps/health/GrowIn";

export interface ChartPoint {
  key: string;
  /** Axis / tooltip label. */
  label: string;
  /** Bar height (sum charts) or the top of the range (range charts). */
  value: number;
  /** Bottom of the range bar (heart rate min); omitted for plain bars. */
  low?: number;
  /** Tooltip text. */
  text: string;
}

const H = 170;
const AXIS_H = 20;

/** Bar chart (or min-max range bars) that fills the card width; hovering a bar shows its value above the chart,
 *  like scrubbing in health apps. Up to four axis labels. */
export default function HealthChart({ points, color, goal }: { points: ChartPoint[]; color: string; goal?: number }) {
  const t = useSettingsTheme();
  const [hover, setHover] = useState<number | null>(null);
  const top = Math.max(1, goal ?? 0, ...points.map((p) => p.value)) * 1.08;
  const floor = points.some((p) => p.low !== undefined) ? Math.min(...points.filter((p) => p.value > 0).map((p) => p.low ?? 0), 999) * 0.9 : 0;
  const span = Math.max(1, top - floor);
  const every = Math.max(1, Math.ceil(points.length / 4));
  const active = hover !== null ? points[hover] : null;
  const y = (v: number) => ((v - floor) / span) * 100;

  return (
    <div className="flex flex-col gap-[calc(var(--u)*8)]">
      <p className="h-[calc(var(--u)*18)] text-[calc(var(--u)*13)] font-semibold tabular-nums" style={{ color: active ? color : t.muted }}>
        {active ? `${active.label} · ${active.text}` : ""}
      </p>
      <div className="relative" style={{ height: `calc(var(--u) * ${H})` }} onPointerLeave={() => setHover(null)}>
        {[0, 0.5, 1].map((share) => (
          <span key={share} className="absolute inset-x-0 h-px" style={{ bottom: `${share * 100}%`, background: t.divider }} />
        ))}
        {goal !== undefined && goal > 0 && (
          <span className="absolute inset-x-0 border-t border-dashed" style={{ bottom: `${y(goal)}%`, borderColor: color, opacity: 0.6 }} />
        )}
        <div className="absolute inset-0 flex items-end gap-[calc(var(--u)*3)]">
          {points.map((p, i) => {
            const bottom = p.low !== undefined && p.value > 0 ? y(p.low) : 0;
            const height = p.value > 0 ? Math.max(1.5, y(p.value) - bottom) : 0;
            return (
              <span key={p.key} className="relative h-full min-w-0 flex-1 cursor-pointer" onPointerEnter={() => setHover(i)}>
                <GrowBar
                  index={i}
                  className="absolute inset-x-[10%] rounded-[calc(var(--u)*3)] transition-opacity duration-100"
                  style={{ bottom: `${bottom}%`, height: `${height}%`, background: color, opacity: hover === null || hover === i ? 1 : 0.35 }}
                />
              </span>
            );
          })}
        </div>
      </div>
      <div className="flex" style={{ height: `calc(var(--u) * ${AXIS_H})` }}>
        {points.map((p, i) => (
          <span key={p.key} className="min-w-0 flex-1 overflow-visible text-[calc(var(--u)*11)] whitespace-nowrap" style={{ color: t.muted }}>
            {i % every === 0 ? p.label : ""}
          </span>
        ))}
      </div>
    </div>
  );
}
