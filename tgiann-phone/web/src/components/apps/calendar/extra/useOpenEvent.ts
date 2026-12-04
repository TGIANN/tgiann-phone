import { useAppDispatch } from "@/app/hooks";
import { pushCalendarView, upsertCalendarEvents } from "@/store/calendarSlice";
import type { CalendarEvent } from "@/types/calendar";

/** Puts the event into the slice (browse results may be outside the loaded months) and pushes its detail. */
export function useOpenEvent() {
  const dispatch = useAppDispatch();
  return (ev: CalendarEvent) => {
    dispatch(upsertCalendarEvents([ev]));
    dispatch(pushCalendarView({ name: "event", key: ev.key }));
  };
}
