import { cn } from "@/lib/utils";
import { monthCells, weekdayLetters, type CalendarLocale } from "@/components/home/widgets/calendarModel";
import type { WidgetTheme } from "@/components/home/widgets/widgetTheme";

interface MonthGridProps {
  today: Date;
  cal: CalendarLocale;
  theme: WidgetTheme;
  /** "mini": medium widget side grid. "full": large widget body. */
  variant: "mini" | "full";
}

const SIZES = {
  mini: {
    head: "h-[calc(var(--u)*15)] text-[calc(var(--u)*11)] leading-none font-semibold",
    cell: "h-[calc(var(--u)*15)] text-[calc(var(--u)*11)] leading-none font-semibold",
    dot: "size-[calc(var(--u)*16)]",
  },
  full: {
    head: "h-[calc(var(--u)*24)] text-[calc(var(--u)*12)] leading-none font-semibold",
    cell: "h-[calc(var(--u)*38)] text-[calc(var(--u)*16)] leading-none font-medium",
    dot: "size-[calc(var(--u)*32)]",
  },
};

/** Current month in weeks, today on a red circle. */
export default function MonthGrid({ today, cal, theme, variant }: MonthGridProps) {
  const s = SIZES[variant];
  const day = today.getDate();
  return (
    <div className="grid grid-cols-7 tabular-nums">
      {weekdayLetters(cal).map((letter, i) => (
        <span key={`h${i}`} className={cn("flex items-center justify-center", s.head)} style={{ color: theme.muted }}>
          {letter}
        </span>
      ))}
      {monthCells(today, cal.weekStart).map((n, i) => (
        <span key={i} className={cn("flex items-center justify-center", s.cell)}>
          {n !== null && (
            <span
              className={cn("flex items-center justify-center rounded-full", s.dot)}
              style={n === day ? { background: theme.red, color: theme.onRed } : { color: theme.text }}
            >
              {n}
            </span>
          )}
        </span>
      ))}
    </div>
  );
}
