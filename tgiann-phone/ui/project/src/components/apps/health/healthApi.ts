import { fetchNui } from "@/lib/nui";
import type { AwardState } from "@/components/apps/health/healthAwards";

/** One hour of today: steps, kcal and the heart rate range. */
export interface HealthHour {
  s: number;
  k: number;
  /** Heart rate min / max / sum / sample count. */
  n: number;
  x: number;
  a: number;
  c: number;
}

/** One server day of the account (meters, kcal, minutes). `standHours` is a 24 bit mask. */
export interface HealthDay {
  day: string;
  steps: number;
  walk: number;
  cycle: number;
  swim: number;
  climb: number;
  kcal: number;
  exercise: number;
  standHours: number;
  hrMin: number;
  hrMax: number;
  hrAvg: number;
  hrRest: number;
  hours?: HealthHour[];
}

export interface HealthGoals {
  move: number;
  exercise: number;
  stand: number;
  steps: number;
}

/** The tracker's minute not uploaded yet (client side), added to today. */
export interface HealthPending {
  steps: number;
  walk: number;
  cycle: number;
  swim: number;
  climb: number;
  kcal: number;
  exercise: number;
}

export interface HealthData {
  today: HealthDay;
  /** Days before today, oldest first. */
  history: HealthDay[];
  goals: HealthGoals;
  hidden: boolean;
  /** Server hour of the day. */
  hour: number;
  pending?: HealthPending;
  /** Earned awards by id. */
  awards: Record<string, AwardState>;
}

export type BoardRange = "day" | "week" | "all";
export type BoardMetric = "steps" | "kcal" | "walk";

export interface BoardRow {
  accountId: number;
  name: string;
  avatar?: string;
  value: number;
}

export interface BoardData {
  rows: BoardRow[];
  me: { value: number; rank?: number };
  myId: number;
  hidden: boolean;
}

const MOCK_NAMES = ["Lumi Hart", "Nico Vale", "Ari Stone", "Mara Quinn", "Theo Lark", "Iris Bloom", "Kai Rowan", "Juno Reyes", "Ezra Finch", "Nova Lane"];

function mockBoard(range: BoardRange, metric: BoardMetric): BoardData {
  const scale = (range === "day" ? 1 : range === "week" ? 6 : 40) * (metric === "steps" ? 14000 : metric === "kcal" ? 700 : 11000);
  const rows = MOCK_NAMES.map((name, i) => ({ accountId: i + 1, name, value: Math.round(scale * (1 - i * 0.085)) }));
  return { rows, me: { value: rows[4].value, rank: 5 }, myId: 5, hidden: false };
}

export interface HealthLive {
  heartRate: number;
  activity: string;
}

const dayKey = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

function mockDay(offset: number, seed: number): HealthDay {
  const r = (n: number) => Math.round((Math.sin(seed * 12.9898 + n) * 0.5 + 0.5) * 1000) / 1000;
  const steps = Math.round(3500 + r(1) * 9000);
  return {
    day: dayKey(offset),
    steps,
    walk: Math.round(steps * 0.78),
    cycle: r(2) > 0.6 ? Math.round(r(3) * 9000) : 0,
    swim: r(4) > 0.8 ? Math.round(r(5) * 800) : 0,
    climb: Math.round(r(6) * 60),
    kcal: Math.round(180 + r(7) * 420),
    exercise: Math.round(8 + r(8) * 40),
    standHours: ((1 << Math.round(6 + r(9) * 8)) - 1) << 7,
    hrMin: 58 + Math.round(r(10) * 8),
    hrMax: 128 + Math.round(r(11) * 50),
    hrAvg: 78 + Math.round(r(12) * 12),
    hrRest: 64 + Math.round(r(13) * 6),
  };
}

function mockHealth(): HealthData {
  // A filled day at any clock time, so the preview never shows an empty morning
  const hour = Math.max(new Date().getHours(), 16);
  const hours: HealthHour[] = Array.from({ length: 24 }, (_, h) => {
    if (h > hour || h < 7) return { s: 0, k: 0, n: 0, x: 0, a: 0, c: 0 };
    const busy = Math.abs(Math.sin(h * 1.7));
    const avg = Math.round(72 + busy * 40);
    return { s: Math.round(busy * 1400), k: Math.round(10 + busy * 55), n: avg - 12, x: avg + Math.round(busy * 40), a: avg * 60, c: 60 };
  });
  const today = mockDay(0, 99);
  today.hours = hours;
  today.steps = hours.reduce((t, h) => t + h.s, 0);
  today.kcal = hours.reduce((t, h) => t + h.k, 0);
  today.standHours = hours.reduce((mask, h, i) => (h.s > 200 ? mask | (1 << i) : mask), 0);
  return { today, history: Array.from({ length: 29 }, (_, i) => mockDay(i - 29, i + 1)), goals: { move: 400, exercise: 30, stand: 12, steps: 10000 }, hidden: false, hour, awards: { first_move: { count: 1, first: Date.now() - 86400000 * 9, last: Date.now() - 86400000 * 9 }, perfect_day: { count: 4, first: Date.now() - 86400000 * 8, last: Date.now() - 3600000 }, steps_10k: { count: 6, first: Date.now() - 86400000 * 7, last: Date.now() - 7200000 }, move_streak_7: { count: 1, first: Date.now() - 86400000, last: Date.now() - 86400000 }, walk_marathon: { count: 1, first: Date.now() - 86400000 * 3, last: Date.now() - 86400000 * 3 } } };
}

export const healthApi = {
  get: (days: number) => fetchNui<HealthData | false>("healthGet", { days }, { mockData: __PHONE_MOCK__ ? mockHealth() : undefined, mockDelay: 200 }).catch(() => false as const),
  live: () =>
    fetchNui<HealthLive | false>("healthLive", {}, { mockData: __PHONE_MOCK__ ? { heartRate: 72 + Math.round(Math.random() * 6), activity: "rest" } : undefined, mockDelay: 0 }).catch(() => false as const),
  board: (range: BoardRange, metric: BoardMetric) =>
    fetchNui<BoardData | false>("healthBoard", { range, metric }, { mockData: __PHONE_MOCK__ ? mockBoard(range, metric) : undefined, mockDelay: 250 }).catch(() => false as const),
  setHidden: (hidden: boolean) => fetchNui<boolean>("healthHidden", { hidden }, { mockData: __PHONE_MOCK__ ? true : undefined, mockDelay: 150 }).catch(() => false),
  setGoals: (goals: HealthGoals) => fetchNui<boolean>("healthGoals", goals, { mockData: __PHONE_MOCK__ ? true : undefined, mockDelay: 150 }).catch(() => false),
};

/** Today with the minute the tracker has not uploaded yet. */
export function liveToday(data: HealthData): HealthDay {
  const p = data.pending;
  if (!p) return data.today;
  const t = data.today;
  return {
    ...t,
    steps: t.steps + Math.floor(p.steps),
    walk: t.walk + Math.floor(p.walk),
    cycle: t.cycle + Math.floor(p.cycle),
    swim: t.swim + Math.floor(p.swim),
    climb: t.climb + Math.floor(p.climb),
    kcal: t.kcal + Math.floor(p.kcal),
    exercise: t.exercise + Math.floor(p.exercise / 60),
  };
}

export const standCount = (mask: number) => {
  let count = 0;
  for (let i = 0; i < 24; i++) if ((mask >> i) & 1) count++;
  return count;
};
