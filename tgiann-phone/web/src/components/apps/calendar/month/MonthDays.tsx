import { motion } from "motion/react";
import { useAnim } from "@/lib/anim";
import { cn } from "@/lib/utils";
import { useCalendarTheme, textOn } from "@/components/apps/calendar/calendarTheme";
import type { MonthCell, MonthLayout } from "@/components/apps/calendar/month/monthModel";

/** Row pitch and column centers of the Figma grid (249:1300): 7 columns spread edge to edge over 358u. */
export const ROW_H = 52;
const colX = (c: number) => 10 + (c * 338) / 6;
const CIRCLE = 46;
const RANGE_H = 36;
/** Row centers start half a circle down so the first row's selection circle stays inside the grid box (its parent clips). */
const rowY = (r: number) => r * ROW_H + CIRCLE / 2;
/** How far the first circle reaches above the first day number's line; MonthCalendar pulls the grid up by this to keep the Figma rhythm. */
export const GRID_TOP_BLEED = CIRCLE / 2 - 10;

interface MonthDaysProps {
  layout: MonthLayout;
  selected: number;
  today: number;
  onPick: (cell: MonthCell) => void;
  dayLabel: (ms: number) => string;
}

/** Day numbers, multi-day range bars (918:9407), the selection circle and per-day event dots. */
export default function MonthDays({ layout, selected, today, onPick, dayLabel }: MonthDaysProps) {
  const t = useCalendarTheme();
  const anim = useAnim();
  const { rows, segments, dots, ranged } = layout;
  const rangeColor = new Map<number, string>();
  for (const s of segments) for (let c = s.from; c <= s.to; c++) rangeColor.set(rows[s.row][c].ms, s.color);
  let selPos: { r: number; c: number } | null = null;
  rows.forEach((row, r) => row.forEach((cell, c) => {
    if (cell.ms === selected) selPos = { r, c };
  }));
  const sel = selPos as { r: number; c: number } | null;

  return (
    <div className="relative w-full" style={{ height: `calc(var(--u) * ${rows.length * ROW_H - 12 + GRID_TOP_BLEED})` }}>
      {segments.map((s) => (
        <div
          key={s.key}
          className="absolute rounded-full"
          style={{
            left: `calc(var(--u) * ${colX(s.from) - RANGE_H / 2 - 2})`,
            top: `calc(var(--u) * ${rowY(s.row) - RANGE_H / 2})`,
            width: `calc(var(--u) * ${colX(s.to) - colX(s.from) + RANGE_H + 4})`,
            height: `calc(var(--u) * ${RANGE_H})`,
            background: s.color,
          }}
        />
      ))}
      {sel && (
        <motion.div
          {...anim.calSelectPop}
          animate={{ ...(anim.calSelectPop.animate as object), x: `calc(var(--u) * ${colX(sel.c) - CIRCLE / 2})`, y: `calc(var(--u) * ${rowY(sel.r) - CIRCLE / 2})` }}
          transition={anim.calSelect.transition}
          initial={false}
          className="absolute top-0 left-0 rounded-full"
          style={{ width: `calc(var(--u) * ${CIRCLE})`, height: `calc(var(--u) * ${CIRCLE})`, background: t.accent, boxShadow: t.cardShadow }}
        />
      )}
      {rows.map((row, r) =>
        row.map((cell, c) => {
          const isSel = cell.ms === selected;
          const isToday = cell.ms === today;
          const range = rangeColor.get(cell.ms);
          const color = isSel ? t.onAccent : range ? textOn(range).text : isToday ? t.accent : cell.inMonth ? t.text : t.muted;
          const dayDots = dots.get(cell.ms);
          return (
            <button
              key={cell.ms}
              type="button"
              aria-label={dayLabel(cell.ms)}
              aria-pressed={isSel}
              onClick={() => onPick(cell)}
              className={cn(
                "absolute flex cursor-pointer flex-col items-center justify-start rounded-full pt-[calc(var(--u)*13)] outline-none transition-colors duration-150",
                !isSel && !ranged.has(cell.ms) && "hover:bg-[var(--cal-hover)]",
              )}
              style={{
                left: `calc(var(--u) * ${colX(c) - CIRCLE / 2})`,
                top: `calc(var(--u) * ${rowY(r) - CIRCLE / 2})`,
                width: `calc(var(--u) * ${CIRCLE})`,
                height: `calc(var(--u) * ${CIRCLE})`,
                color,
                outlineColor: t.accent,
                ["--cal-hover" as string]: t.hover,
              }}
            >
              <span className={cn("text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] tabular-nums", isToday || isSel ? "font-semibold" : "font-medium")}>{String(cell.day).padStart(2, "0")}</span>
              {dayDots && (
                <span className="mt-[calc(var(--u)*1)] flex gap-[calc(var(--u)*2)]">
                  {dayDots.map((d) => (
                    <span key={d} className="size-[calc(var(--u)*4)] rounded-full" style={{ background: isSel ? t.onAccent : range ? textOn(range).text : d }} />
                  ))}
                </span>
              )}
            </button>
          );
        }),
      )}
    </div>
  );
}
