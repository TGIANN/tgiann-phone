import type { CalendarEvent } from "@/types/calendar";
import { addDays, eventDaySpan, eventEnd, eventOnDay, startOfDay } from "@/components/apps/calendar/calendarFormat";

/** Hour pitch: the Figma labels sit 52u apart but its one-hour blocks are ~79u tall; 64u keeps a one-hour block readable. */
export const HOUR_H = 64;
/** Empty space above 00:00 inside the scroll canvas. */
export const TIMELINE_PAD = 12;
const MIN_BLOCK_MIN = 30;
const PUBLIC_DURATION_MIN = 60;

export interface TimelineBlock {
  event: CalendarEvent;
  /** Minutes from the day's midnight, clipped to the day. */
  from: number;
  to: number;
  col: number;
  cols: number;
}

/** All-day events and multi-day events covering the whole day go to the all-day row. */
export function isAllDayOn(ev: CalendarEvent, dayMs: number): boolean {
  if (ev.allDay) return true;
  if (eventDaySpan(ev) < 2) return false;
  return ev.start <= dayMs && eventEnd(ev) >= addDays(dayMs, 1);
}

export const minutesToU = (min: number) => TIMELINE_PAD + (min / 60) * HOUR_H;

/** Timed blocks of one day, overlapping ones split into side-by-side columns. */
export function layoutDay(events: CalendarEvent[], dayMs: number): { blocks: TimelineBlock[]; allDay: CalendarEvent[] } {
  const day = startOfDay(dayMs);
  const next = addDays(day, 1);
  const dayMin = (next - day) / 60_000;
  const allDay: CalendarEvent[] = [];
  const timed: TimelineBlock[] = [];

  for (const ev of events) {
    if (!eventOnDay(ev, day)) continue;
    if (isAllDayOn(ev, day)) {
      allDay.push(ev);
      continue;
    }
    const end = ev.end == null ? ev.start + PUBLIC_DURATION_MIN * 60_000 : eventEnd(ev);
    const from = Math.max(0, (ev.start - day) / 60_000);
    const to = Math.min(dayMin, Math.max(from + MIN_BLOCK_MIN, (end - day) / 60_000));
    timed.push({ event: ev, from, to, col: 0, cols: 1 });
  }

  timed.sort((a, b) => a.from - b.from || b.to - a.to);
  let cluster: TimelineBlock[] = [];
  let clusterEnd = -1;
  const colEnds: number[] = [];
  const flush = () => {
    const cols = Math.max(1, colEnds.length);
    for (const b of cluster) b.cols = cols;
    cluster = [];
    colEnds.length = 0;
  };

  for (const b of timed) {
    if (b.from >= clusterEnd) flush();
    let col = colEnds.findIndex((end) => end <= b.from);
    if (col === -1) {
      col = colEnds.length;
      colEnds.push(b.to);
    } else colEnds[col] = b.to;
    b.col = col;
    cluster.push(b);
    clusterEnd = Math.max(clusterEnd, b.to);
  }
  flush();

  return { blocks: timed, allDay };
}
