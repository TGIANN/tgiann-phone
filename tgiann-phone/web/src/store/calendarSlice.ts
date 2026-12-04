import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { CalendarBoot, CalendarDelta, CalendarEvent, CalendarFilter, CalendarView } from "@/types/calendar";

const startOfDay = (ms: number) => {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

const startOfMonth = (ms: number) => {
  const d = new Date(ms);
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

export interface CalendarState {
  boot: CalendarBoot | null;
  events: Record<string, CalendarEvent>;
  /** Loaded month keys "YYYY-M" (month index 0-based). */
  loadedMonths: string[];
  /** Local midnight (ms) of the selected day. */
  selectedDate: number;
  /** First day (ms) of the month shown in the month view. */
  monthCursor: number;
  /** Navigation stack; the last entry is on screen. Always starts with month. */
  stack: CalendarView[];
  drawerOpen: boolean;
  filter: CalendarFilter;
  query: string;
}

const now = Date.now();

const initialState: CalendarState = {
  boot: null,
  events: {},
  loadedMonths: [],
  selectedDate: startOfDay(now),
  monthCursor: startOfMonth(now),
  stack: [{ name: "month" }],
  drawerOpen: false,
  filter: { personal: true, public: true, hidden: [] },
  query: "",
};

export const monthKey = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${d.getMonth()}`;
};

const slice = createSlice({
  name: "calendar",
  initialState,
  reducers: {
    setCalendarBoot: (s, a: PayloadAction<CalendarBoot>) => {
      s.boot = a.payload;
    },
    /** Events of one or more loaded months (replaces the events that fall inside those months). */
    mergeCalendarMonth: (s, a: PayloadAction<{ months: string[]; events: CalendarEvent[] }>) => {
      const months = new Set(a.payload.months);
      for (const key of Object.keys(s.events)) {
        if (months.has(monthKey(s.events[key].start))) delete s.events[key];
      }
      for (const ev of a.payload.events) s.events[ev.key] = ev;
      for (const m of months) if (!s.loadedMonths.includes(m)) s.loadedMonths.push(m);
    },
    upsertCalendarEvents: (s, a: PayloadAction<CalendarEvent[]>) => {
      for (const ev of a.payload) s.events[ev.key] = ev;
    },
    applyCalendarDelta: (s, a: PayloadAction<CalendarDelta>) => {
      const d = a.payload;
      if (d.type === "upsert") s.events[d.event.key] = d.event;
      else delete s.events[d.key];
    },
    removeCalendarEvent: (s, a: PayloadAction<string>) => {
      delete s.events[a.payload];
      s.stack = s.stack.filter((v) => !(("key" in v) && v.key === a.payload));
      if (s.stack.length === 0) s.stack = [{ name: "month" }];
    },
    selectCalendarDate: (s, a: PayloadAction<number>) => {
      s.selectedDate = startOfDay(a.payload);
    },
    setCalendarMonth: (s, a: PayloadAction<number>) => {
      s.monthCursor = startOfMonth(a.payload);
    },
    pushCalendarView: (s, a: PayloadAction<CalendarView>) => {
      s.stack.push(a.payload);
      s.drawerOpen = false;
    },
    popCalendarView: (s) => {
      if (s.stack.length > 1) s.stack.pop();
    },
    resetCalendarNav: (s) => {
      s.stack = [{ name: "month" }];
      s.drawerOpen = false;
    },
    setCalendarDrawer: (s, a: PayloadAction<boolean>) => {
      s.drawerOpen = a.payload;
    },
    setCalendarFilter: (s, a: PayloadAction<Partial<CalendarFilter>>) => {
      s.filter = { ...s.filter, ...a.payload };
    },
    setCalendarQuery: (s, a: PayloadAction<string>) => {
      s.query = a.payload;
    },
    /** Phone reopened (maybe by another character): boot and months reload on next view, events and navigation stay until then. */
    staleCalendarData: (s) => {
      s.boot = null;
      s.loadedMonths = [];
    },
    /** Account or character changed: drop everything loaded. */
    invalidateCalendar: () => initialState,
  },
});

export const {
  setCalendarBoot,
  mergeCalendarMonth,
  upsertCalendarEvents,
  applyCalendarDelta,
  removeCalendarEvent,
  selectCalendarDate,
  setCalendarMonth,
  pushCalendarView,
  popCalendarView,
  resetCalendarNav,
  setCalendarDrawer,
  setCalendarFilter,
  setCalendarQuery,
  invalidateCalendar,
  staleCalendarData,
} = slice.actions;
export default slice.reducer;
