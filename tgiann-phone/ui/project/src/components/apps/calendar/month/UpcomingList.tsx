import { CalendarX } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { pushCalendarView } from "@/store/calendarSlice";
import type { CalendarEvent } from "@/types/calendar";
import VirtualList from "@/components/VirtualList";
import EmptyState from "@/components/common/EmptyState";
import { ScrollEdgeHeader } from "@/components/ScrollEdge";
import { useScrollEdge } from "@/components/useScrollEdge";
import { useToday } from "@/components/home/widgets/calendarModel";
import { useCalendarTheme } from "@/components/apps/calendar/calendarTheme";
import { useVisibleEvents } from "@/components/apps/calendar/useCalendarData";
import { addDays, eventEnd, eventOnDay, startOfDay } from "@/components/apps/calendar/calendarFormat";
import EventRow from "@/components/apps/calendar/parts/EventRow";

const WINDOW_DAYS = 31;
const MAX_ROWS = 60;
const EDGE_H = 40;

/** Events from the selected day on (already finished ones dropped on today), Figma 249:1343. */
export default function UpcomingList() {
  const t = useCalendarTheme();
  const lang = useLang();
  const dispatch = useAppDispatch();
  const selected = useAppSelector((s) => s.calendar.selectedDate);
  const eventsEnabled = useAppSelector((s) => s.calendar.boot?.eventsEnabled === true);
  const now = useToday().getTime();
  const all = useVisibleEvents();
  const from = selected === startOfDay(now) ? now : selected;
  const until = addDays(selected, WINDOW_DAYS);
  const edge = useScrollEdge(selected);
  const items = all.filter((ev) => eventEnd(ev) >= from && ev.start < until).slice(0, MAX_ROWS);

  const renderItem = (ev: CalendarEvent) => (
    <div className="px-[calc(var(--u)*16)]">
      <EventRow event={ev} showDate={!eventOnDay(ev, selected)} />
    </div>
  );

  return (
    <>
      <div className="mt-[calc(var(--u)*20)] mb-[calc(var(--u)*16)] flex items-center justify-between px-[calc(var(--u)*16)] leading-[calc(var(--u)*22)]" style={{ color: t.textSoft }}>
        <p className="text-[calc(var(--u)*16)] font-semibold">{lang("UI_CAL_UPCOMING")}</p>
        <button
          type="button"
          onClick={() => dispatch(pushCalendarView(eventsEnabled ? { name: "browse" } : { name: "day" }))}
          className="-mr-[calc(var(--u)*6)] cursor-pointer rounded-[calc(var(--u)*6)] px-[calc(var(--u)*6)] text-right text-[calc(var(--u)*12)] outline-none transition duration-150 hover:opacity-70"
          style={{ outlineColor: t.accent }}
        >
          {lang("UI_CAL_SEE_ALL")}
        </button>
      </div>
      <div className="relative min-h-0 flex-1">
        <ScrollEdgeHeader dimRef={edge.dimRef} titleRef={edge.titleRef} bg={t.bg} color={t.text} height={EDGE_H} />
        <VirtualList
          items={items}
          renderItem={renderItem}
          estimateSize={76}
          gap={8}
          paddingEnd={96}
          onScroll={edge.onScroll}
          getItemKey={(ev) => ev.key}
          className="ph-scroll absolute inset-0 overflow-y-auto"
          empty={<EmptyState icon={CalendarX} size="md" theme={{ chip: t.card, text: t.text, muted: t.muted }} title={lang("UI_CAL_NO_UPCOMING")} className="pt-[calc(var(--u)*12)]" />}
        />
      </div>
    </>
  );
}
