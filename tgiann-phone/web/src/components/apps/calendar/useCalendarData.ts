import { useEffect } from "react";
import { fetchNui } from "@/lib/nui";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useIsAppPreview } from "@/lib/appPreview";
import { mergeCalendarMonth, monthKey, setCalendarBoot } from "@/store/calendarSlice";
import type { CalendarBoot, CalendarCategory, CalendarEvent, CalendarFilter, CalendarSource } from "@/types/calendar";
import { MOCK_CAL } from "@/dev/mockCalendar";
import { eventEnd } from "@/components/apps/calendar/calendarFormat";

let bootInFlight = false;
const monthsInFlight = new Set<string>();

const monthStart = (ms: number, offset = 0) => {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth() + offset, 1).getTime();
};

/** Boot payload (flags, categories, event types), fetched once per account. Null until it arrives. */
export function useCalendarBoot(enabled = true): CalendarBoot | null {
  const dispatch = useAppDispatch();
  const preview = useIsAppPreview();
  const boot = useAppSelector((s) => s.calendar.boot);

  useEffect(() => {
    if (!enabled || boot || preview || bootInFlight) return;
    bootInFlight = true;
    fetchNui<CalendarBoot>("calendarBoot", {}, { mockData: MOCK_CAL?.boot(), mockDelay: 150 })
      .then((data) => {
        if (data && Array.isArray(data.categories)) dispatch(setCalendarBoot(data));
      })
      .catch(() => {})
      .finally(() => {
        bootInFlight = false;
      });
  }, [enabled, boot, preview, dispatch]);

  return boot;
}

/** Filter from the drawer: source toggles and hidden categories / types. */
export function passesFilter(ev: CalendarEvent, filter: CalendarFilter): boolean {
  if (ev.source === "personal" ? !filter.personal : !filter.public) return false;
  return !filter.hidden.includes(ev.category);
}

/** Loads the month of `monthMs` (plus both neighbours for swiping) into the slice. */
export function useEnsureMonths(monthMs: number, enabled = true) {
  const dispatch = useAppDispatch();
  const preview = useIsAppPreview();
  const loaded = useAppSelector((s) => s.calendar.loadedMonths);

  useEffect(() => {
    if (!enabled || preview) return;
    const wanted = [-1, 0, 1].map((o) => monthStart(monthMs, o)).filter((m) => !loaded.includes(monthKey(m)) && !monthsInFlight.has(monthKey(m)));
    if (wanted.length === 0) return;
    const months = wanted.map(monthKey);
    const from = wanted[0];
    const to = monthStart(wanted[wanted.length - 1], 1) - 1;
    for (const m of months) monthsInFlight.add(m);
    fetchNui<{ events: CalendarEvent[] }>("calendarMonth", { from, to }, { mockData: MOCK_CAL?.month(from, to), mockDelay: 200 })
      .then((data) => {
        dispatch(mergeCalendarMonth({ months, events: Array.isArray(data?.events) ? data.events.map(normalizeCalendarEvent) : [] }));
      })
      .catch(() => {})
      .finally(() => {
        for (const m of months) monthsInFlight.delete(m);
      });
  }, [monthMs, enabled, loaded, preview, dispatch]);
}

/** Every loaded event that passes the drawer filter, sorted by start. */
export function useVisibleEvents(): CalendarEvent[] {
  const events = useAppSelector((s) => s.calendar.events);
  const filter = useAppSelector((s) => s.calendar.filter);
  return Object.values(events)
    .filter((ev) => passesFilter(ev, filter))
    .sort((a, b) => a.start - b.start || a.title.localeCompare(b.title));
}

/** Ensures the month of `monthMs` is loaded and returns its filtered events (multi-day events overlapping it included). */
export function useMonthEvents(monthMs: number): CalendarEvent[] {
  useEnsureMonths(monthMs);
  const events = useVisibleEvents();
  const from = monthStart(monthMs);
  const to = monthStart(monthMs, 1);
  return events.filter((ev) => ev.start < to && eventEnd(ev) >= from);
}

/** Server leaves optional fields nil: they arrive missing instead of null. */
export function normalizeCalendarEvent(ev: CalendarEvent): CalendarEvent {
  return {
    ...ev,
    description: ev.description ?? "",
    location: ev.location ?? "",
    end: ev.end ?? null,
    coords: ev.coords ?? null,
    image: ev.image ?? null,
    creatorName: ev.creatorName ?? null,
    creatorImage: ev.creatorImage ?? null,
    reminder: ev.reminder ?? null,
    allDay: ev.allDay === true,
    mine: ev.mine === true,
    approved: ev.approved !== false,
  };
}

const FALLBACK_COLOR = "#8e8e93";

/** Category / type label in the phone language (`labels[lang]`), falling back to the server-resolved `label`. */
export function categoryLabel(cat: CalendarCategory | null | undefined, lang: string | null): string {
  if (!cat) return "";
  return (lang && cat.labels?.[lang]) || cat.label;
}

/** `categoryLabel` bound to the current phone language. */
export function useCategoryLabel(): (cat: CalendarCategory | null | undefined) => string {
  const lang = useAppSelector((s) => s.lang.current);
  return (cat) => categoryLabel(cat, lang);
}

/** Category (personal) or event type (public) of an event with its label in the phone language; unknown ids get a neutral fallback. */
export function useCategory(id: string, source: CalendarSource): CalendarCategory {
  const boot = useAppSelector((s) => s.calendar.boot);
  const lang = useAppSelector((s) => s.lang.current);
  const cat = findCategory(boot, id, source);
  return { ...cat, label: categoryLabel(cat, lang) };
}

export function findCategory(boot: CalendarBoot | null, id: string, source: CalendarSource): CalendarCategory {
  const list = source === "personal" ? boot?.categories : boot?.eventTypes;
  const found = list?.find((c) => c.id === id);
  if (found) return found;
  const generic = source === "public" ? list?.[0] : undefined;
  return generic ? { ...generic, id } : { id, label: id, icon: id, color: FALLBACK_COLOR };
}
