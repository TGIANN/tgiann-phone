import type { AppDispatch, RootState } from "@/app/store";
import { addNotification } from "@/store/notifSlice";
import { applyCalendarDelta, invalidateCalendar } from "@/store/calendarSlice";
import { MOCK_CAL } from "@/dev/mockCalendar";

/** Dev panel buttons for the Calendar app mocks. */
export const CALENDAR_DEV_ACTIONS: { label: string; run: (dispatch: AppDispatch, state: RootState) => void }[] = [
  {
    label: "Calendar: tgiann-event on/off",
    run: (dispatch) => {
      MOCK_CAL?.toggleEvents();
      dispatch(invalidateCalendar());
    },
  },
  {
    label: "Calendar: admin on/off",
    run: (dispatch) => {
      MOCK_CAL?.toggleAdmin();
      dispatch(invalidateCalendar());
    },
  },
  {
    label: "Calendar: live delta",
    run: (dispatch, state) => {
      if (MOCK_CAL && state.calendar.boot) dispatch(applyCalendarDelta({ type: "upsert", event: MOCK_CAL.deltaEvent() }));
    },
  },
  {
    label: "Calendar: reminder notif",
    run: (dispatch) => {
      const start = Date.now() + 15 * 60_000;
      dispatch(
        addNotification({
          app: "calendar",
          title: "Project Meeting",
          message: "Starts in 15 min · Meeting Room A",
          clickData: { type: "calendar", key: "p:1", start, end: start + 60 * 60_000, allDay: false, location: "Meeting Room A", color: "#0A84FF" },
        }),
      );
    },
  },
  {
    label: "Calendar: reminder notif (all day)",
    run: (dispatch) => {
      const start = new Date();
      start.setHours(24, 0, 0, 0);
      dispatch(
        addNotification({
          app: "calendar",
          title: "Road Trip",
          message: "Starts in 5 hours",
          clickData: { type: "calendar", key: "p:5", start: start.getTime(), end: start.getTime() + 86_400_000, allDay: true, color: "#34C759" },
        }),
      );
    },
  },
];
