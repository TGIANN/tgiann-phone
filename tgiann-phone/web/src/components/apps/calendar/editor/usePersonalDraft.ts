import { useState } from "react";
import { useLang } from "@/hooks/useLang";
import type { CalendarBoot, CalendarCoords, CalendarEvent, CalendarSavePayload } from "@/types/calendar";
import { LAST_MINUTE, LIMITS, addDays, atMinutes, daysBetween, defaultStartMinutes, minutesOf, startOfDay } from "./editorUtils";

export type PersonalField = "title" | "end" | "location" | "description" | "category";

/** Personal event form state, validation and payload (contract: title 1..80, location ≤ 80, description ≤ 1000, end ≥ start, span ≤ 31 days). */
export function usePersonalDraft(editing: CalendarEvent | undefined, presetDay: number, boot: CalendarBoot | null) {
  const lang = useLang();
  const [title, setTitle] = useState(editing?.title ?? "");
  const [day, setDayRaw] = useState(() => (editing ? startOfDay(editing.start) : presetDay));
  const [endDay, setEndDay] = useState(() => (editing ? startOfDay(editing.end ?? editing.start) : presetDay));
  const [startMin, setStartMinRaw] = useState(() => (editing ? minutesOf(editing.start) : defaultStartMinutes(presetDay)));
  const [endMin, setEndMin] = useState(() => (editing ? minutesOf(editing.end ?? editing.start) : Math.min(LAST_MINUTE, defaultStartMinutes(presetDay) + 60)));
  const [allDay, setAllDay] = useState(editing?.allDay ?? false);
  const [multiDay, setMultiDayRaw] = useState(() => (editing ? daysBetween(editing.start, editing.end ?? editing.start) > 0 : false));
  const [location, setLocation] = useState(editing?.location ?? "");
  const [coords, setCoords] = useState<CalendarCoords | null>(editing?.coords ?? null);
  const [categoryPick, setCategory] = useState(editing?.category ?? "");
  const [description, setDescription] = useState(editing?.description ?? "");
  const [reminder, setReminder] = useState<number | null>(editing?.reminder ?? null);
  const [tried, setTried] = useState(false);

  const categories = boot?.categories ?? [];
  const category = categoryPick || categories[0]?.id || "";
  const reminderOptions = boot?.reminderOptions ?? [];

  const setDay = (next: number) => {
    const span = Math.max(0, daysBetween(day, endDay));
    setDayRaw(next);
    setEndDay(addDays(next, span));
  };

  const setStartMin = (next: number) => {
    const duration = Math.max(0, endMin - startMin);
    setStartMinRaw(next);
    if (!multiDay) setEndMin(Math.min(LAST_MINUTE, next + duration));
  };

  const setMultiDay = (on: boolean) => {
    setMultiDayRaw(on);
    setEndDay(on ? addDays(day, Math.max(1, daysBetween(day, endDay))) : day);
  };

  const lastDay = multiDay ? endDay : day;
  const start = allDay ? day : atMinutes(day, startMin);
  const end = allDay ? atMinutes(lastDay, LAST_MINUTE) : atMinutes(lastDay, endMin);
  const trimmed = title.trim();

  const errors: Partial<Record<PersonalField, string>> = {};
  if (trimmed.length < 1) errors.title = lang("UI_CAL_ED_ERR_TITLE");
  else if (trimmed.length > LIMITS.personalTitle) errors.title = lang("UI_CAL_ED_ERR_TITLE_LEN", 1, LIMITS.personalTitle);
  if (end < start) errors.end = lang("UI_CAL_ED_ERR_END");
  else if (daysBetween(start, end) > LIMITS.spanDays) errors.end = lang("UI_CAL_ED_ERR_SPAN", LIMITS.spanDays);
  if (location.trim().length > LIMITS.location) errors.location = lang("UI_CAL_ED_ERR_LOCATION", LIMITS.location);
  if (description.trim().length > LIMITS.personalDescription) errors.description = lang("UI_CAL_ED_ERR_DESC_MAX", LIMITS.personalDescription);
  if (categories.length > 0 && !categories.some((c) => c.id === category)) errors.category = lang("UI_CAL_ED_ERR_CATEGORY");

  const valid = Object.keys(errors).length === 0;

  const payload = (): CalendarSavePayload => ({
    id: editing?.id,
    title: trimmed,
    description: description.trim(),
    start,
    end,
    allDay,
    location: location.trim(),
    coords,
    category,
    reminder: reminder !== null && reminderOptions.includes(reminder) ? reminder : null,
  });

  return {
    title, setTitle,
    day, setDay,
    endDay, setEndDay,
    startMin, setStartMin,
    endMin, setEndMin,
    allDay, setAllDay,
    multiDay, setMultiDay,
    location, setLocation,
    coords, setCoords,
    category, setCategory, categories,
    description, setDescription,
    reminder, setReminder, reminderOptions,
    start,
    errors: tried ? errors : {},
    validate: () => {
      setTried(true);
      return valid;
    },
    payload,
  };
}

export type PersonalDraft = ReturnType<typeof usePersonalDraft>;
