import type { WidgetProps } from "@/lib/widgets";
import { cn } from "@/lib/utils";
import { monthName, useCalendarLocale, useToday, weekdayName } from "@/components/home/widgets/calendarModel";
import { useWidgetTheme } from "@/components/home/widgets/widgetTheme";
import MonthGrid from "@/components/home/widgets/MonthGrid";
import CalendarWidgetEvents from "@/components/home/widgets/CalendarWidgetEvents";

/** Real date: small = day card, medium = day card + mini month, large = full month; today's next events once the Calendar app loaded them. A tap opens Calendar (home onTap). */
export default function CalendarWidget({ size, editing }: WidgetProps) {
  const theme = useWidgetTheme();
  const cal = useCalendarLocale();
  const today = useToday();
  const weekday = weekdayName(today, cal).toLocaleUpperCase(cal.locale);

  if (size === "large") {
    return (
      <div className={cn("flex size-full flex-col p-[calc(var(--u)*16)] select-none", editing && "pointer-events-none")} style={{ background: theme.bg, color: theme.text }}>
        <span className="text-[calc(var(--u)*12)] leading-[calc(var(--u)*15)] font-semibold" style={{ color: theme.red }}>
          {weekday}
        </span>
        <span className="mb-[calc(var(--u)*6)] text-[calc(var(--u)*24)] leading-[calc(var(--u)*30)] font-semibold">
          {monthName(today, cal)} {today.getDate()}
        </span>
        <MonthGrid today={today} cal={cal} theme={theme} variant="full" />
        <div className="flex-1" />
        <CalendarWidgetEvents today={today} theme={theme} max={2} />
      </div>
    );
  }

  return (
    <div className={cn("flex size-full gap-[calc(var(--u)*12)] p-[calc(var(--u)*16)] select-none", editing && "pointer-events-none")} style={{ background: theme.bg, color: theme.text }}>
      <div className={cn("flex min-w-0 flex-col", size === "medium" ? "w-[calc(var(--u)*118)] shrink-0" : "flex-1")}>
        <span className="truncate text-[calc(var(--u)*12)] leading-[calc(var(--u)*15)] font-semibold" style={{ color: theme.red }}>
          {weekday}
        </span>
        <span className="text-[calc(var(--u)*46)] leading-[calc(var(--u)*52)] font-light tabular-nums">{today.getDate()}</span>
        <div className="flex-1" />
        <CalendarWidgetEvents today={today} theme={theme} max={1} />
      </div>
      {size === "medium" && (
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="mb-[calc(var(--u)*2)] truncate text-[calc(var(--u)*11)] leading-[calc(var(--u)*14)] font-semibold" style={{ color: theme.red }}>
            {monthName(today, cal).toLocaleUpperCase(cal.locale)}
          </span>
          <MonthGrid today={today} cal={cal} theme={theme} variant="mini" />
        </div>
      )}
    </div>
  );
}
