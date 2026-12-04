import type { CalendarEvent, CalendarResult } from "@/types/calendar";
import { MOCK_CAL } from "@/dev/mockCalendar";
import type { BrowseRequest, EventStatsPayload, StatsPeriod, StatsPeriodKey } from "@/components/apps/calendar/extra/statsTypes";
import { mockPhoto } from "@/dev/mockMedia";

/** Browser-mode data for the calendar extras (browse, approvals, stats). Undefined in production builds. */
const DEV = __PHONE_MOCK__;
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

const IMAGES = [
  mockPhoto("cal-meetup"),
  mockPhoto("cal-party"),
  mockPhoto("cal-race"),
  mockPhoto("cal-show"),
];

const SEED: [string, string, number, boolean, boolean, string][] = [
  ["Harbor Night Market", "market", 3, true, false, "Vesper Lane"],
  ["Sunset Car Meet", "carmeet", 26, true, true, "Rico Marsh"],
  ["Rooftop DJ Set", "nightclub", 50, false, false, "Ivy Calder"],
  ["Mountain Hike Club", "offroad", 74, true, false, "Otto Brenner"],
  ["Beach Volleyball Cup", "sports", 5 * 24, true, false, "Nova Reyes"],
  ["Casino Gala", "casino", 7 * 24, false, true, "Rico Marsh"],
  ["Street Food Fest", "festival", 10 * 24, true, false, "Mila Stone"],
  ["Charity Run", "charity", 14 * 24, false, false, "Theo Vance"],
  ["Jazz in the Park", "concert", -20, true, false, "Ivy Calder"],
  ["Pier Fishing Day", "fishing", -3 * 24, true, true, "Rico Marsh"],
  ["Halloween Warmup", "party", -9 * 24, true, false, "Otto Brenner"],
  ["Legion Square Rally", "rally", -16 * 24, true, false, "Nova Reyes"],
];

const now = Date.now();
const universe: CalendarEvent[] = SEED.map(([title, type, hours, approved, mine, creator], i) => ({
  key: `e:${900 + i}`,
  id: 900 + i,
  source: "public",
  title,
  description: `**${title}** is open to everyone. Bring friends and arrive early for the best spots.`,
  start: Math.round((now + hours * HOUR) / (15 * 60_000)) * 15 * 60_000,
  end: null,
  allDay: false,
  location: "",
  coords: { x: 215.4, y: -810.2, z: 30.7 },
  category: type,
  image: i % 5 === 3 ? null : IMAGES[i % IMAGES.length],
  creatorName: creator,
  creatorImage: null,
  mine,
  approved,
  reminder: null,
}));

const sameDay = (a: number, b: number) => new Date(a).toDateString() === new Date(b).toDateString();

export const mockCalendarBrowse = DEV
  ? (req: BrowseRequest): { events: CalendarEvent[] } => {
      const t = Date.now();
      const q = req.query.trim().toLowerCase();
      const admin = MOCK_CAL?.isAdmin === true;
      if (req.filter === "pending" && !admin) return { events: [] };
      const events = universe.filter((ev) => {
        if (!ev.approved && !admin) return false;
        if (q && !ev.title.toLowerCase().includes(q)) return false;
        if (req.types.length && !req.types.includes(ev.category)) return false;
        if (req.filter === "today") return sameDay(ev.start, t);
        if (req.filter === "upcoming") return ev.start > t;
        if (req.filter === "expired") return ev.start < t;
        if (req.filter === "pending") return !ev.approved;
        return ev.mine;
      });
      return { events };
    }
  : undefined;

export const MOCK_CAL_APPROVE: CalendarResult | undefined = DEV ? { ok: true } : undefined;
export const MOCK_CAL_DELETE: CalendarResult | undefined = DEV ? { ok: true } : undefined;

const ORGANIZERS = [
  { citizenId: "DEV1001", name: "Rico Marsh", job: "Mechanic" },
  { citizenId: "DEV1002", name: "Ivy Calder", job: "DJ" },
  { citizenId: "DEV1003", name: "Nova Reyes", job: "Police" },
  { citizenId: "DEV1004", name: "Otto Brenner", job: "Taxi" },
  { citizenId: "DEV1005", name: "Mila Stone", job: "Chef" },
  { citizenId: "DEV1006", name: "Theo Vance", job: "Unemployed" },
];

const JOBS = [
  { job: "mechanic", label: "Mechanic" },
  { job: "police", label: "Police" },
  { job: "dj", label: "DJ" },
  { job: "taxi", label: "Taxi" },
  { job: "unemployed", label: "Unemployed" },
];

function period(total: number, scale: number): StatsPeriod {
  if (total === 0) return { total: 0, topPlayers: [], topJobs: [] };
  return {
    total,
    topPlayers: ORGANIZERS.map((p, i) => ({ ...p, count: Math.max(1, Math.round((12 - i * 2) * scale)), img: i === 1 ? mockPhoto("cal-org") : null })),
    topJobs: JOBS.map((j, i) => ({ ...j, count: Math.max(1, Math.round((14 - i * 3) * scale)) })),
  };
}

export const mockCalendarStats = DEV
  ? (): EventStatsPayload => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const daily = Array.from({ length: 30 }, (_, i) => ({ t: Math.floor((today.getTime() - (29 - i) * DAY) / 1000), count: [0, 1, 3, 2, 0, 4, 6, 2, 1, 0, 5, 3, 2, 7, 1][(i * 7) % 15] }));
      const sum = (days: number) => daily.slice(30 - days).reduce((a, d) => a + d.count, 0);
      const totals: Record<StatsPeriodKey, number> = { thisWeek: sum(today.getDay() || 7), thisMonth: sum(today.getDate()), last7: sum(7), last15: sum(15), last30: sum(30), allTime: sum(30) + 184 };
      return {
        totals,
        daily,
        periods: {
          thisWeek: period(totals.thisWeek, 0.25),
          thisMonth: period(totals.thisMonth, 0.6),
          last7: period(totals.last7, 0.3),
          last15: period(totals.last15, 0.5),
          last30: period(totals.last30, 0.9),
          allTime: period(totals.allTime, 3),
        },
      };
    }
  : undefined;
