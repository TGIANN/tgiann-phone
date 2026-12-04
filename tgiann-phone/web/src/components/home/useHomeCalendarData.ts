import { useAppSelector } from "@/app/hooks";
import { useCalendarBoot, useEnsureMonths } from "@/components/apps/calendar/useCalendarData";
import { useDayStart } from "@/components/home/widgets/calendarModel";

/** Keeps the calendar boot and the current month loaded while the unlocked home screen is up, for the Calendar icon pip and widget. */
export function useHomeCalendarData() {
  const enabled = useAppSelector((s) => s.phone.open && s.phone.lockState === "unlocked" && s.phone.activeApp === null && !s.phone.unavailableApps.includes("calendar"));
  const day = useDayStart();
  const d = new Date(day);
  useCalendarBoot(enabled);
  useEnsureMonths(new Date(d.getFullYear(), d.getMonth(), 1).getTime(), enabled);
}
