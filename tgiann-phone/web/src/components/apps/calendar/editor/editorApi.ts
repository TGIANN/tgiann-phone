import { fetchNui } from "@/lib/nui";
import type { CalendarCoords, CalendarPublishPayload, CalendarResult, CalendarSavePayload } from "@/types/calendar";
import { mockCalendarCoords, mockCalendarPublish, mockCalendarSave } from "@/dev/mockCalendarEditor";

const DEV = __PHONE_MOCK__;

export const saveCalendarEvent = (payload: CalendarSavePayload) =>
  fetchNui<CalendarResult>("calendarSave", payload, { mockData: DEV ? mockCalendarSave(payload) : undefined, mockDelay: 450 }).catch(() => null);

export const publishCalendarEvent = (payload: CalendarPublishPayload) =>
  fetchNui<CalendarResult>("calendarPublish", payload, { mockData: DEV ? mockCalendarPublish(payload) : undefined, mockDelay: 450 }).catch(() => null);

export const fetchCalendarCoords = (mode: "current" | "waypoint") =>
  fetchNui<{ coords: CalendarCoords | null }>("calendarCoords", { mode }, { mockData: DEV ? mockCalendarCoords(mode) : undefined, mockDelay: 250 })
    .then((res) => res?.coords ?? null)
    .catch(() => null);
