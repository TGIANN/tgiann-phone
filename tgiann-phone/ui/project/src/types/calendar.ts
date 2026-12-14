export type CalendarSource = "personal" | "public";

export interface CalendarCoords {
  x: number;
  y: number;
  z: number;
}

export interface CalendarEvent {
  /** "p:<id>" personal, "e:<id>" public (tgiann-event). */
  key: string;
  id: number;
  source: CalendarSource;
  title: string;
  /** Plain text (personal) or Markdown (public). */
  description: string;
  /** Epoch ms. */
  start: number;
  /** Epoch ms; null for public events (they have no end). */
  end: number | null;
  allDay: boolean;
  /** Free text location label ("" when none). */
  location: string;
  coords: CalendarCoords | null;
  /** Personal: category id; public: tgiann-event type key. */
  category: string;
  image: string | null;
  creatorName: string | null;
  creatorImage: string | null;
  /** Created by this player (public) / always true for personal. */
  mine: boolean;
  /** Public events waiting for admin approval are false. */
  approved: boolean;
  /** Minutes before start for a phone notification (personal only). */
  reminder: number | null;
}

export interface CalendarCategory {
  id: string;
  label: string;
  /** Per-language labels (tgiann-event types); the UI picks the current phone language, `label` is the fallback. */
  labels?: Record<string, string>;
  /** Icon key resolved by the UI icon registry (lucide), unknown keys fall back to a default glyph. */
  icon: string;
  /** Hex color. */
  color: string;
}

export interface CalendarBoot {
  /** tgiann-event is running: public events, publish, approvals, stats. */
  eventsEnabled: boolean;
  isAdmin: boolean;
  needApproval: boolean;
  categories: CalendarCategory[];
  eventTypes: CalendarCategory[];
  /** Reminder choices in minutes offered by the editor. */
  reminderOptions: number[];
}

export interface CalendarSavePayload {
  id?: number;
  title: string;
  description: string;
  start: number;
  end: number;
  allDay: boolean;
  location: string;
  coords: CalendarCoords | null;
  category: string;
  reminder: number | null;
}

export interface CalendarPublishPayload {
  title: string;
  description: string;
  image: string;
  start: number;
  category: string;
  coords: CalendarCoords;
}

export interface CalendarResult {
  ok: boolean;
  error?: string;
  event?: CalendarEvent;
}

export type CalendarDelta = { type: "upsert"; event: CalendarEvent } | { type: "remove"; key: string };

export type CalendarView =
  | { name: "month" }
  | { name: "day" }
  | { name: "event"; key: string }
  | { name: "editor"; key: string | null }
  | { name: "search" }
  | { name: "browse" }
  | { name: "approvals" }
  | { name: "stats" };

/** Visible sources in the month/day views (drawer toggles). */
export interface CalendarFilter {
  personal: boolean;
  public: boolean;
  /** Hidden category / type ids. */
  hidden: string[];
}
