import type { CSSProperties, ReactNode } from "react";
import type { CalendarEvent } from "@/types/calendar";
import CategoryIcon from "@/components/apps/calendar/CategoryIcon";
import { useCategory } from "@/components/apps/calendar/useCalendarData";
import { formatRange } from "@/components/apps/calendar/calendarFormat";
import { useExtraTheme } from "@/components/apps/calendar/extra/extraTheme";
import { PendingBadge } from "@/components/apps/calendar/extra/parts";
import { useOpenEvent } from "@/components/apps/calendar/extra/useOpenEvent";

export const EVENT_ROW_H = 76;

/** Figma "Upcoming Events" row: category circle, title, time range, category dot. `subtitle` replaces the range. */
export default function EventRow({ ev, subtitle, footer }: { ev: CalendarEvent; subtitle?: string; footer?: ReactNode }) {
  const t = useExtraTheme();
  const category = useCategory(ev.category, ev.source);
  const open = useOpenEvent();
  return (
    <div className="overflow-hidden rounded-[calc(var(--u)*12)]" style={{ background: t.card, boxShadow: t.cardShadow }}>
      <button
        type="button"
        onClick={() => open(ev)}
        className="flex w-full cursor-pointer items-center gap-[calc(var(--u)*14)] p-[calc(var(--u)*8)] pr-[calc(var(--u)*14)] text-left transition-[background-color,transform,translate,scale,rotate] duration-150 hover:bg-[var(--row-hover)] active:scale-98"
        style={{ minHeight: `calc(var(--u) * ${EVENT_ROW_H})`, "--row-hover": t.hover } as CSSProperties}
      >
        <CategoryIcon category={category} size={60} />
        <span className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*6)]">
          <span className="flex min-w-0 items-center gap-[calc(var(--u)*6)]">
            <span className="truncate text-[calc(var(--u)*15)] leading-[calc(var(--u)*19)] font-medium" style={{ color: t.textSoft }}>
              {ev.title}
            </span>
            {ev.source === "public" && !ev.approved && <PendingBadge />}
          </span>
          <span className="truncate text-[calc(var(--u)*13)] leading-[calc(var(--u)*16)]" style={{ color: t.muted }}>
            {subtitle ?? formatRange(ev)}
          </span>
        </span>
        <span aria-hidden className="size-[calc(var(--u)*6)] shrink-0 rounded-full" style={{ background: category.color }} />
      </button>
      {footer}
    </div>
  );
}
