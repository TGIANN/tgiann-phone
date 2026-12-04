import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useIsAppPreview } from "@/lib/appPreview";
import type { CalendarBoot, CalendarEvent } from "@/types/calendar";
import { loadList } from "@/components/apps/calendar/extra/extraStore";

/** Public events waiting for approval; only admins ever see them. */
export function usePendingEvents(boot: CalendarBoot | null): CalendarEvent[] {
  const events = useAppSelector((s) => s.calendar.events);
  if (!boot?.eventsEnabled || !boot.isAdmin) return [];
  return Object.values(events)
    .filter((ev) => ev.source === "public" && !ev.approved)
    .sort((a, b) => a.start - b.start);
}

/** Pulls every pending event into the slice for admins. */
export function useLoadPending(boot: CalendarBoot | null, active: boolean) {
  const dispatch = useAppDispatch();
  const preview = useIsAppPreview();
  const enabled = Boolean(boot?.eventsEnabled);
  const admin = Boolean(boot?.isAdmin);

  useEffect(() => {
    if (!active || preview || !enabled || !admin) return;
    reloadPending(dispatch);
  }, [active, preview, enabled, admin, dispatch]);
}

export function reloadPending(dispatch: ReturnType<typeof useAppDispatch>) {
  return loadList(dispatch, "approvals", [{ filter: "pending", types: [], query: "" }]);
}
