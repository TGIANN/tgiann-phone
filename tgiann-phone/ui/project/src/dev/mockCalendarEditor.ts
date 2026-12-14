import type { CalendarCoords, CalendarPublishPayload, CalendarResult, CalendarSavePayload } from "@/types/calendar";
import { MOCK_CAL } from "@/dev/mockCalendar";

/** Browser-mode answers for the calendar editor callbacks. A title of "fail" returns a server error. */
let nextPersonalId = 9000;
let nextPublicId = 700;

export function mockCalendarSave(p: CalendarSavePayload): CalendarResult {
  if (p.title.trim().toLowerCase() === "fail") return { ok: false, error: "UI_CAL_ERR_FAILED" };
  const id = p.id ?? nextPersonalId++;
  return {
    ok: true,
    event: {
      key: `p:${id}`,
      id,
      source: "personal",
      title: p.title,
      description: p.description,
      start: p.start,
      end: p.end,
      allDay: p.allDay,
      location: p.location,
      coords: p.coords,
      category: p.category,
      image: null,
      creatorName: null,
      creatorImage: null,
      mine: true,
      approved: true,
      reminder: p.reminder,
    },
  };
}

export function mockCalendarPublish(p: CalendarPublishPayload): CalendarResult {
  if (p.title.trim().toLowerCase() === "fail") return { ok: false, error: "UI_CAL_ERR_FAILED" };
  const id = nextPublicId++;
  if (!MOCK_CAL?.isAdmin) return { ok: true };
  return {
    ok: true,
    event: {
      key: `e:${id}`,
      id,
      source: "public",
      title: p.title,
      description: p.description,
      start: p.start,
      end: null,
      allDay: false,
      location: "",
      coords: p.coords,
      category: p.category,
      image: p.image,
      creatorName: "Rowan Pike",
      creatorImage: null,
      mine: true,
      approved: false,
      reminder: null,
    },
  };
}

export function mockCalendarCoords(mode: "current" | "waypoint"): { coords: CalendarCoords | null } {
  return { coords: mode === "current" ? { x: 215.42, y: -810.18, z: 30.73 } : { x: -1037.8, y: -2737.61, z: 20.17 } };
}
