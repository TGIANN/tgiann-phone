import type { CalendarBoot, CalendarEvent } from "@/types/calendar";
import { addDays, eventDaySpan, eventOnDay, startOfDay } from "@/components/apps/calendar/calendarFormat";
import { findCategory } from "@/components/apps/calendar/useCalendarData";

export interface MonthCell {
  /** Local midnight. */
  ms: number;
  day: number;
  inMonth: boolean;
}

export interface RangeSegment {
  key: string;
  row: number;
  from: number;
  to: number;
  color: string;
}

export interface MonthLayout {
  rows: MonthCell[][];
  segments: RangeSegment[];
  /** Local midnight → dot colors (max 3) of events not drawn as a range. */
  dots: Map<number, string[]>;
  /** Days painted by a range bar (white numbers). */
  ranged: Set<number>;
}

/** Weeks of the month of `monthMs` padded with the neighbouring days. */
export function monthRows(monthMs: number, weekStart: 0 | 1): MonthCell[][] {
  const first = new Date(monthMs);
  first.setDate(1);
  first.setHours(0, 0, 0, 0);
  const lead = (first.getDay() - weekStart + 7) % 7;
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const count = Math.ceil((lead + days) / 7) * 7;
  const start = addDays(first.getTime(), -lead);
  const rows: MonthCell[][] = [];
  for (let i = 0; i < count; i++) {
    const ms = addDays(start, i);
    const d = new Date(ms);
    if (i % 7 === 0) rows.push([]);
    rows[rows.length - 1].push({ ms, day: d.getDate(), inMonth: d.getMonth() === first.getMonth() });
  }
  return rows;
}

/** Range bars for multi-day events (one per day, earliest and longest first) and dots for the rest. */
export function layoutMonth(rows: MonthCell[][], events: CalendarEvent[], boot: CalendarBoot | null): MonthLayout {
  const segments: RangeSegment[] = [];
  const ranged = new Set<number>();
  const dots = new Map<number, string[]>();
  const multi = events.filter((ev) => ev.source === "personal" && eventDaySpan(ev) > 1).sort((a, b) => a.start - b.start || eventDaySpan(b) - eventDaySpan(a));
  const drawn = new Set<string>();

  for (const ev of multi) {
    const color = findCategory(boot, ev.category, ev.source).color;
    const first = startOfDay(ev.start);
    const last = addDays(first, eventDaySpan(ev) - 1);
    rows.forEach((row, r) => {
      let from = -1;
      let to = -1;
      row.forEach((cell, c) => {
        if (cell.ms < first || cell.ms > last || ranged.has(cell.ms)) {
          if (from !== -1 && to === -1) to = c - 1;
          return;
        }
        if (from === -1) from = c;
      });
      if (from === -1) return;
      if (to === -1) to = 6;
      for (let c = from; c <= to; c++) ranged.add(row[c].ms);
      segments.push({ key: `${ev.key}:${r}`, row: r, from, to, color });
      drawn.add(ev.key);
    });
  }

  for (const row of rows) {
    for (const cell of row) {
      const colors: string[] = [];
      for (const ev of events) {
        if (drawn.has(ev.key) || !eventOnDay(ev, cell.ms)) continue;
        const color = findCategory(boot, ev.category, ev.source).color;
        if (!colors.includes(color)) colors.push(color);
        if (colors.length === 3) break;
      }
      if (colors.length) dots.set(cell.ms, colors);
    }
  }

  return { rows, segments, dots, ranged };
}
