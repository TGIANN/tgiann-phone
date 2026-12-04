import { useAppSelector } from "@/app/hooks";
import type { CalendarView } from "@/types/calendar";
import NavStack, { type NavScreen } from "@/components/nav/NavStack";
import { useCalendarTheme } from "@/components/apps/calendar/calendarTheme";
import { useCalendarBoot } from "@/components/apps/calendar/useCalendarData";
import MonthView from "@/components/apps/calendar/month/MonthView";
import DayView from "@/components/apps/calendar/day/DayView";
import EventDetail from "@/components/apps/calendar/event/EventDetail";
import CalendarEditor from "@/components/apps/calendar/editor/CalendarEditor";
import CalendarDrawer from "@/components/apps/calendar/extra/CalendarDrawer";
import CalendarSearch from "@/components/apps/calendar/extra/CalendarSearch";
import CalendarBrowse from "@/components/apps/calendar/extra/CalendarBrowse";
import CalendarApprovals from "@/components/apps/calendar/extra/CalendarApprovals";
import CalendarStats from "@/components/apps/calendar/extra/CalendarStats";

function renderView(view: CalendarView) {
  switch (view.name) {
    case "day":
      return <DayView />;
    case "event":
      return <EventDetail eventKey={view.key} />;
    case "editor":
      return <CalendarEditor />;
    case "search":
      return <CalendarSearch />;
    case "browse":
      return <CalendarBrowse />;
    case "approvals":
      return <CalendarApprovals />;
    case "stats":
      return <CalendarStats />;
    default:
      return <MonthView />;
  }
}

const viewKey = (view: CalendarView, i: number) => `${i}:${view.name}:${"key" in view ? (view.key ?? "new") : ""}`;

/** Calendar app: month root, pushed screens from `calendar.stack`, the editor as a full-height modal when it is on top, and the drawer. */
export default function CalendarApp() {
  const t = useCalendarTheme();
  useCalendarBoot();
  const stack = useAppSelector((s) => s.calendar.stack);
  const top = stack[stack.length - 1];
  const modalUp = stack.length > 1 && top.name === "editor";
  const pushed = stack.slice(1, modalUp ? -1 : undefined);
  const screens: NavScreen[] = pushed.map((view, i) => ({ key: viewKey(view, i + 1), node: renderView(view) }));

  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: t.bg }}>
      <NavStack screens={screens} modal={modalUp ? renderView(top) : null} modalKey={viewKey(top, stack.length - 1)} modalBg="#000000">
        <MonthView />
      </NavStack>
      <CalendarDrawer />
    </div>
  );
}
