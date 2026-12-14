import { createSelector } from "@reduxjs/toolkit";
import type { RootState } from "@/app/store";
import { monthKey } from "@/store/calendarSlice";
import { eventEnd, eventOnDay, startOfDay } from "@/components/apps/calendar/calendarFormat";
import { passesFilter } from "@/components/apps/calendar/useCalendarData";

/**
 * Events still ahead today at `now` (the home Calendar pip, same rows the Calendar widget lists): they overlap today
 * (multi-day and all-day included), pass the drawer filter and have not ended yet. 0 until this month is loaded.
 */
export const selectTodayEventCount = createSelector(
  [(s: RootState) => s.calendar.events, (s: RootState) => s.calendar.filter, (s: RootState) => s.calendar.loadedMonths, (_s: RootState, now: number) => now],
  (events, filter, loadedMonths, now) => {
    if (!loadedMonths.includes(monthKey(now))) return 0;
    const day = startOfDay(now);
    let count = 0;
    for (const key in events) {
      const ev = events[key];
      if (eventOnDay(ev, day) && eventEnd(ev) >= now && passesFilter(ev, filter)) count++;
    }
    return count;
  }
);

/** First event still ahead (or running) today at `now`, by start; null until this month is loaded. */
export const selectNextEventToday = createSelector(
  [(s: RootState) => s.calendar.events, (s: RootState) => s.calendar.filter, (s: RootState) => s.calendar.loadedMonths, (_s: RootState, now: number) => now],
  (events, filter, loadedMonths, now) => {
    if (!loadedMonths.includes(monthKey(now))) return null;
    const day = startOfDay(now);
    let next: (typeof events)[string] | null = null;
    for (const key in events) {
      const ev = events[key];
      if (!eventOnDay(ev, day) || eventEnd(ev) < now || !passesFilter(ev, filter)) continue;
      if (!next || ev.start < next.start) next = ev;
    }
    return next;
  }
);
