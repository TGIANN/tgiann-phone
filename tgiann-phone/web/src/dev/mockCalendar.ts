import type { CalendarBoot, CalendarEvent, CalendarResult } from "@/types/calendar";
import { mockEventTypes } from "@/dev/mockEventTypes";

/** Stateful browser-mode backend for the Calendar app. Undefined in production builds. */
const DEV = __PHONE_MOCK__;

const HOUR = 3_600_000;
/** Figma sample picture, served by the dev server only (a static import would ship it in the build). */
const eventSample = "/src/assets/calendar/event-sample.webp";

let eventsEnabled = true;

const day = (offset: number, hour = 0, minute = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  d.setHours(hour, minute, 0, 0);
  return d.getTime();
};

const base = { description: "", location: "", coords: null, image: null, creatorName: null, creatorImage: null, mine: true, approved: true, reminder: null, allDay: false };

function personal(id: number, title: string, category: string, start: number, end: number, extra: Partial<CalendarEvent> = {}): CalendarEvent {
  return { ...base, key: `p:${id}`, id, source: "personal", title, category, start, end, reminder: 15, ...extra };
}

function publicEvent(id: number, title: string, category: string, start: number, extra: Partial<CalendarEvent> = {}): CalendarEvent {
  return {
    ...base,
    key: `e:${id}`,
    id,
    source: "public",
    title,
    category,
    start,
    end: null,
    image: eventSample,
    coords: { x: 215.4, y: -810.1, z: 30.7 },
    creatorName: "Max Harlow",
    description: "**Everyone is welcome!**\n\nBring your *best* ride and meet the crew at Legion Square.\n\n- Free drinks\n- Live music\n- Photo contest",
    mine: false,
    ...extra,
  };
}

function seed(): CalendarEvent[] {
  return [
    personal(1, "Project Meeting", "work", day(0, 10), day(0, 11), { location: "Meeting Room A", description: "Quarterly planning with the team." }),
    personal(2, "Gaming Meeting", "gaming", day(0, 13), day(0, 15), { location: "Gaming Lab" }),
    personal(3, "Dentist", "personal", day(0, 10, 30), day(0, 11, 30)),
    personal(4, "Music Concert", "music", day(0, 16), day(0, 17), { location: "Vinewood Bowl" }),
    personal(5, "Road Trip", "personal", day(2), day(6) - 1, { allDay: true, location: "Paleto Bay", description: "Pack light.\nLeave early." }),
    personal(6, "Gym", "personal", day(1, 8), day(1, 9)),
    personal(7, "Client Call", "work", day(-3, 15), day(-3, 15, 45)),
    personal(8, "Night Shift", "work", day(-6, 22), day(-5, 6)),
    personal(9, "Tournament", "gaming", day(9, 19), day(9, 23)),
    personal(10, "Anniversary", "personal", day(12), day(13) - 1, { allDay: true }),
    publicEvent(1, "Street Race Night", "race", day(0, 21), { creatorName: "Rico Vance" }),
    publicEvent(2, "Car Meet", "carmeet", day(3, 18), { approved: false, mine: true, creatorName: "Sam Keller", description: "Sunday car meet at the docks." }),
    publicEvent(3, "Beach Party", "party", day(5, 20, 30), { creatorName: "Lena Marsh" }),
    publicEvent(4, "Charity Run", "charity", day(-2, 9), { creatorName: "Nora Quinn" }),
    publicEvent(5, "Casino Night", "casino", day(8, 22), { approved: false, creatorName: "Dex Holloway" }),
  ];
}

let store: CalendarEvent[] = DEV ? seed() : [];

const visible = (ev: CalendarEvent, admin: boolean) => ev.source === "personal" || (eventsEnabled && (ev.approved || admin));

export const MOCK_CAL = DEV
  ? {
      /** `?calAdmin=0` starts the mock as a regular player. */
      isAdmin: new URLSearchParams(window.location.search).get("calAdmin") !== "0",
      boot(): CalendarBoot {
        return {
          eventsEnabled,
          isAdmin: this.isAdmin,
          needApproval: true,
          categories: [
            { id: "work", label: "Work", icon: "work", color: "#0089ff" },
            { id: "gaming", label: "Gaming", icon: "gaming", color: "#ffae57" },
            { id: "music", label: "Music", icon: "music", color: "#73b74e" },
            { id: "personal", label: "Personal", icon: "personal", color: "#af52de" },
          ],
          eventTypes: eventsEnabled
? mockEventTypes() : [],
          reminderOptions: [0, 5, 10, 15, 30, 60, 1440],
        };
      },
      month(from: number, to: number): { events: CalendarEvent[] } {
        return { events: store.filter((ev) => visible(ev, this.isAdmin) && ev.start <= to && (ev.end ?? ev.start) >= from) };
      },
      remove(key: string): CalendarResult {
        store = store.filter((ev) => ev.key !== key);
        return { ok: true };
      },
      approve(id: number): CalendarResult {
        const ev = store.find((e) => e.key === `e:${id}`);
        if (!ev) return { ok: false, error: "UI_CAL_ERR_NOT_FOUND" };
        ev.approved = true;
        return { ok: true, event: { ...ev } };
      },
      toggleAdmin() {
        this.isAdmin = !this.isAdmin;
        return this.isAdmin;
      },
      toggleEvents() {
        eventsEnabled = !eventsEnabled;
        return eventsEnabled;
      },
      /** Pushes one more personal event an hour from now (live delta test). */
      deltaEvent(): CalendarEvent {
        const id = 100 + store.length;
        const start = Math.ceil(Date.now() / HOUR) * HOUR;
        const ev = personal(id, "Synced Event", "work", start, start + HOUR);
        store.push(ev);
        return ev;
      },
    }
  : undefined;
