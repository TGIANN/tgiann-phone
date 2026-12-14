import type { CSSProperties } from "react";
import { CalendarDays, UserRound } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import type { CalendarEvent } from "@/types/calendar";
import RemoteImage from "@/components/RemoteImage";
import CategoryIcon from "@/components/apps/calendar/CategoryIcon";
import { useCategory } from "@/components/apps/calendar/useCalendarData";
import {
  formatShortDate,
  formatTime,
  formatWeekdayShort,
} from "@/components/apps/calendar/calendarFormat";
import { useExtraTheme } from "@/components/apps/calendar/extra/extraTheme";
import { useOpenEvent } from "@/components/apps/calendar/extra/useOpenEvent";
import { useToday } from "@/components/home/widgets/calendarModel";
import { PendingBadge } from "@/components/apps/calendar/extra/parts";
import Tooltip from "@/components/Tooltip";

export const EVENT_CARD_H = 236;

/** tgiann-event list card: cover image with the type chip, title, date and organizer. */
export default function EventCard({ ev }: { ev: CalendarEvent }) {
  const t = useExtraTheme();
  const lang = useLang();
  const type = useCategory(ev.category, "public");
  const open = useOpenEvent();
  const today = useToday();
  const past = ev.start < today.getTime();
  return (
    <button
      type="button"
      onClick={() => open(ev)}
      className="group flex w-full cursor-pointer flex-col overflow-hidden rounded-[calc(var(--u)*16)] text-left transition-[transform,box-shadow,translate,scale,rotate] duration-150 active:scale-98"
      style={
        {
          background: t.card,
          boxShadow: t.cardShadow,
          "--card-ring": t.accent,
        } as CSSProperties
      }
    >
      <div className="relative h-[calc(var(--u)*150)] w-full overflow-hidden">
        <RemoteImage
          src={ev.image}
          iconSize={30}
          className="size-full object-cover transition-opacity duration-150 group-hover:opacity-90"
        />
        <span
          className="absolute top-[calc(var(--u)*10)] left-[calc(var(--u)*10)] flex items-center gap-[calc(var(--u)*6)] rounded-full py-[calc(var(--u)*3)] pr-[calc(var(--u)*10)] pl-[calc(var(--u)*3)] text-[calc(var(--u)*12)] font-semibold"
          style={{ background: "rgba(0,0,0,0.6)", color: "#ffffff" }}
        >
          <CategoryIcon category={type} size={22} />
          {type.label}
        </span>
        {!ev.approved && (
          <span
            className="absolute top-[calc(var(--u)*10)] right-[calc(var(--u)*10)] rounded-full"
            style={{ background: t.card }}
          >
            <PendingBadge />
          </span>
        )}
      </div>
      <div className="flex flex-col gap-[calc(var(--u)*6)] px-[calc(var(--u)*14)] pt-[calc(var(--u)*12)] pb-[calc(var(--u)*14)]">
        <p
          className="truncate text-[calc(var(--u)*16)] leading-[calc(var(--u)*20)] font-semibold"
          style={{ color: t.text }}
        >
          {ev.title}
        </p>
        <div
          className="flex items-center gap-[calc(var(--u)*12)] text-[calc(var(--u)*13)] leading-[calc(var(--u)*16)]"
          style={{ color: t.muted }}
        >
          <span
            className="flex shrink-0 items-center gap-[calc(var(--u)*5)]"
            style={{ color: past ? t.muted : t.accent }}
          >
            <CalendarDays
              className="size-[calc(var(--u)*14)]"
              strokeWidth={2}
            />
            {formatWeekdayShort(ev.start)}, {formatShortDate(ev.start)}{" "}
            {formatTime(ev.start)}
          </span>
          {ev.creatorName && (
            <Tooltip label={lang("UI_CAL_BROWSE_BY", ev.creatorName)} asChild>
              <span className="flex min-w-0 items-center gap-[calc(var(--u)*5)]">
                <UserRound
                  className="size-[calc(var(--u)*14)] shrink-0"
                  strokeWidth={2}
                />
                <span className="truncate">{ev.creatorName}</span>
              </span>
            </Tooltip>
          )}
        </div>
      </div>
    </button>
  );
}
