import { useSyncExternalStore } from "react";
import { fetchNui } from "@/lib/nui";
import type { AppDispatch } from "@/app/store";
import { removeCalendarEvent, upsertCalendarEvents } from "@/store/calendarSlice";
import type { CalendarEvent, CalendarResult } from "@/types/calendar";
import type { BrowseRequest, EventStatsPayload, StatsPeriodKey } from "@/components/apps/calendar/extra/statsTypes";
import { MOCK_CAL_APPROVE, MOCK_CAL_DELETE, mockCalendarBrowse, mockCalendarStats } from "@/dev/mockCalendarExtra";

export type LoadStatus = "loading" | "ok" | "error";

export interface KeyList {
  keys: string[];
  status: LoadStatus;
  error?: string;
}

interface ExtraState {
  browse: BrowseRequest;
  lists: Record<string, KeyList>;
  statsPeriod: StatsPeriodKey;
  stats: EventStatsPayload | null;
  statsStatus: LoadStatus;
  statsError?: string;
}

const GENERIC_ERROR = "UI_CAL_ERR_FAILED";

let state: ExtraState = {
  browse: { filter: "upcoming", types: [], query: "" },
  lists: {},
  statsPeriod: "thisWeek",
  stats: null,
  statsStatus: "loading",
};
const listeners = new Set<() => void>();
const seq = new Map<string, number>();

function set(patch: Partial<ExtraState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useExtraStore<T>(select: (s: ExtraState) => T): T {
  return useSyncExternalStore(subscribe, () => select(state));
}

const setList = (key: string, list: KeyList) => set({ lists: { ...state.lists, [key]: list } });

/** Lua drops nil fields: optional values arrive missing instead of null. */
const normalize = (ev: CalendarEvent): CalendarEvent => ({
  ...ev,
  end: ev.end ?? null,
  coords: ev.coords ?? null,
  image: ev.image ?? null,
  creatorName: ev.creatorName ?? null,
  creatorImage: ev.creatorImage ?? null,
  reminder: ev.reminder ?? null,
  location: ev.location ?? "",
  description: ev.description ?? "",
});

async function browse(req: BrowseRequest): Promise<CalendarEvent[]> {
  const res = await fetchNui<{ events?: CalendarEvent[]; error?: string }>("calendarBrowse", req, { mockData: mockCalendarBrowse?.(req), mockDelay: 250 });
  if (!res || !Array.isArray(res.events)) throw new Error(res?.error ?? GENERIC_ERROR);
  return res.events;
}

/** Runs the browse requests, puts every event into the slice and keeps only the keys under `key`. */
export async function loadList(dispatch: AppDispatch, key: string, requests: BrowseRequest[], order: "asc" | "desc" = "asc") {
  const id = (seq.get(key) ?? 0) + 1;
  seq.set(key, id);
  const prev = state.lists[key];
  setList(key, { keys: prev?.keys ?? [], status: "loading" });
  try {
    const pages = await Promise.all(requests.map(browse));
    if (seq.get(key) !== id) return;
    const byKey = new Map<string, CalendarEvent>();
    for (const page of pages) for (const ev of page) byKey.set(ev.key, normalize(ev));
    const events = [...byKey.values()].sort((a, b) => (order === "asc" ? a.start - b.start : b.start - a.start));
    if (events.length) dispatch(upsertCalendarEvents(events));
    setList(key, { keys: events.map((ev) => ev.key), status: "ok" });
  } catch (e) {
    if (seq.get(key) !== id) return;
    setList(key, { keys: prev?.keys ?? [], status: "error", error: e instanceof Error && /^[A-Z0-9_]+$/.test(e.message) ? e.message : GENERIC_ERROR });
  }
}

export const browseKey = (req: BrowseRequest) => `browse:${req.filter}:${[...req.types].sort().join(",")}:${req.query.trim().toLowerCase()}`;

export function setBrowse(patch: Partial<BrowseRequest>) {
  set({ browse: { ...state.browse, ...patch } });
}

export function setStatsPeriod(period: StatsPeriodKey) {
  set({ statsPeriod: period });
}

/** The payload carries every period; the current tab only tells the server which one is on screen. */
export async function loadStats() {
  const id = (seq.get("stats") ?? 0) + 1;
  seq.set("stats", id);
  set({ statsStatus: "loading", statsError: undefined });
  try {
    const res = await fetchNui<EventStatsPayload | { ok: false; error?: string }>("calendarStats", { period: state.statsPeriod }, { mockData: mockCalendarStats?.(), mockDelay: 350 });
    if (seq.get("stats") !== id) return;
    if (res && "totals" in res && Array.isArray(res.daily)) set({ stats: res, statsStatus: "ok" });
    else set({ statsStatus: "error", statsError: (res && "error" in res && res.error) || GENERIC_ERROR });
  } catch {
    if (seq.get("stats") !== id) return;
    set({ statsStatus: "error", statsError: GENERIC_ERROR });
  }
}

export async function approveEvent(dispatch: AppDispatch, ev: CalendarEvent): Promise<string | null> {
  try {
    const res = await fetchNui<CalendarResult>("calendarApprove", { id: ev.id }, { mockData: MOCK_CAL_APPROVE, mockDelay: 250 });
    if (!res?.ok) return res?.error ?? GENERIC_ERROR;
    dispatch(upsertCalendarEvents([res.event ? normalize(res.event) : { ...ev, approved: true }]));
    return null;
  } catch {
    return GENERIC_ERROR;
  }
}

export async function deleteEvent(dispatch: AppDispatch, key: string): Promise<string | null> {
  try {
    const res = await fetchNui<CalendarResult>("calendarDelete", { key }, { mockData: MOCK_CAL_DELETE, mockDelay: 250 });
    if (!res?.ok) return res?.error ?? GENERIC_ERROR;
    dispatch(removeCalendarEvent(key));
    const lists: Record<string, KeyList> = {};
    for (const [k, list] of Object.entries(state.lists)) lists[k] = { ...list, keys: list.keys.filter((x) => x !== key) };
    set({ lists });
    return null;
  } catch {
    return GENERIC_ERROR;
  }
}
