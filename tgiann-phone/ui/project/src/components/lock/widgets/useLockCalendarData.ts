import { useAppSelector } from "@/app/hooks";
import { useCalendarBoot, useEnsureMonths } from "@/components/apps/calendar/useCalendarData";
import { useDayStart } from "@/components/home/widgets/calendarModel";
import type { LockScreenConfig } from "@/lib/lockScreen";

/** Keeps the calendar and this month loaded while the lock screen shows a Calendar widget. */
export function useLockCalendarData(lock: LockScreenConfig) {
  const uses = lock.widgets.inline === "calendar" || lock.widgets.slots.some((slot) => slot.startsWith("calendar."));
  const enabled = useAppSelector((s) => uses && s.phone.open && !s.phone.unavailableApps.includes("calendar"));
  const day = new Date(useDayStart());
  useCalendarBoot(enabled);
  useEnsureMonths(new Date(day.getFullYear(), day.getMonth(), 1).getTime(), enabled);
}
