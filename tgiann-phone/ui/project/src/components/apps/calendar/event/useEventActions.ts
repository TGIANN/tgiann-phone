import { useState } from "react";
import { fetchNui } from "@/lib/nui";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { pushCalendarView, removeCalendarEvent, upsertCalendarEvents } from "@/store/calendarSlice";
import type { CalendarEvent, CalendarResult } from "@/types/calendar";
import { MOCK_CAL } from "@/dev/mockCalendar";
import { normalizeCalendarEvent } from "@/components/apps/calendar/useCalendarData";

/** Edit / delete / approve / waypoint for one event, with the permission rules of the contract. */
export function useEventActions(event: CalendarEvent | undefined) {
  const dispatch = useAppDispatch();
  const isAdmin = useAppSelector((s) => s.calendar.boot?.isAdmin === true);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const personal = event?.source === "personal";
  const canEdit = personal && event?.mine === true;
  const canDelete = !!event && (personal ? event.mine : event.mine || isAdmin);
  const canApprove = !!event && !personal && !event.approved && isAdmin;

  const run = async (name: string, data: object, mock: (() => CalendarResult) | undefined, onOk: (res: CalendarResult) => void) => {
    setBusy(true);
    const res = await fetchNui<CalendarResult>(name, data, { mockData: mock?.(), mockDelay: 250 }).catch(() => null);
    setBusy(false);
    if (res?.ok) onOk(res);
    else setError(res?.error ?? "UI_CAL_ERR_FAILED");
  };

  return {
    busy,
    canEdit,
    canDelete,
    canApprove,
    confirmDelete,
    error,
    askDelete: () => setConfirmDelete(true),
    cancelDelete: () => setConfirmDelete(false),
    clearError: () => setError(null),
    edit: () => {
      if (event) dispatch(pushCalendarView({ name: "editor", key: event.key }));
    },
    remove: () => {
      if (!event || busy) return;
      setConfirmDelete(false);
      const key = event.key;
      void run("calendarDelete", { key }, MOCK_CAL && (() => MOCK_CAL!.remove(key)), () => dispatch(removeCalendarEvent(key)));
    },
    approve: () => {
      if (!event || busy) return;
      const id = event.id;
      void run("calendarApprove", { id }, MOCK_CAL && (() => MOCK_CAL!.approve(id)), (res) => {
        dispatch(upsertCalendarEvents([normalizeCalendarEvent(res.event ?? { ...event, approved: true })]));
      });
    },
    waypoint: () => {
      if (event?.coords) fetchNui("calendarWaypoint", { coords: event.coords }, { mockData: { ok: true } }).catch(() => {});
    },
  };
}
