import { Bell, Menu, Search } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { pushCalendarView, setCalendarDrawer } from "@/store/calendarSlice";
import { useCalendarTheme } from "@/components/apps/calendar/calendarTheme";
import RoundButton from "@/components/apps/calendar/parts/RoundButton";
import CalendarFab from "@/components/apps/calendar/parts/CalendarFab";
import MonthCalendar from "@/components/apps/calendar/month/MonthCalendar";
import UpcomingList from "@/components/apps/calendar/month/UpcomingList";

/** "Calendar of Events" title with the accent word placed by the lang string ("{0}"). */
function Title() {
  const t = useCalendarTheme();
  const lang = useLang();
  const [before, after = ""] = lang("UI_CAL_HEADER", "\u0000").split("\u0000");
  return (
    <p className="w-full text-center text-[calc(var(--u)*18)] leading-[calc(var(--u)*24)] font-semibold" style={{ color: t.text }}>
      {before}
      <span style={{ color: t.accent }}>{lang("UI_CAL_HEADER_ACCENT")}</span>
      {after}
    </p>
  );
}

/** Month screen (Figma 249:1247 / 249:1391): header buttons, title, month grid, upcoming events, add button. */
export default function MonthView() {
  const t = useCalendarTheme();
  const lang = useLang();
  const dispatch = useAppDispatch();
  const boot = useAppSelector((s) => s.calendar.boot);
  const pending = useAppSelector((s) => {
    if (!s.calendar.boot?.isAdmin) return 0;
    let count = 0;
    for (const ev of Object.values(s.calendar.events)) if (ev.source === "public" && !ev.approved) count++;
    return count;
  });
  const showBell = boot?.eventsEnabled === true && boot.isAdmin;

  return (
    <div className="absolute inset-0 flex flex-col pt-[calc(var(--u)*60)]" style={{ background: t.bg }}>
      <div className="flex flex-col gap-[calc(var(--u)*20)] px-[calc(var(--u)*16)]">
        <div className="flex flex-col gap-[calc(var(--u)*16)]">
          <div className="flex w-full items-center justify-between">
            <RoundButton icon={Menu} label={lang("UI_CAL_MENU")} onPress={() => dispatch(setCalendarDrawer(true))} />
            <div className="flex items-center gap-[calc(var(--u)*16)]">
              <RoundButton icon={Search} label={lang("UI_CAL_SEARCH")} onPress={() => dispatch(pushCalendarView({ name: "search" }))} />
              {showBell && (
                <span className="relative inline-flex">
                  <RoundButton icon={Bell} label={lang("UI_CAL_APPROVALS")} onPress={() => dispatch(pushCalendarView({ name: "approvals" }))} />
                  {pending > 0 && (
                    <span className="pointer-events-none absolute -top-[calc(var(--u)*2)] -right-[calc(var(--u)*2)] flex h-[calc(var(--u)*18)] min-w-[calc(var(--u)*18)] items-center justify-center rounded-full px-[calc(var(--u)*5)] text-[calc(var(--u)*11)] font-semibold tabular-nums" style={{ background: t.danger, color: "#ffffff" }}>
                      {pending > 99 ? "99+" : pending}
                    </span>
                  )}
                </span>
              )}
            </div>
          </div>
          <Title />
        </div>
        <MonthCalendar />
      </div>
      <UpcomingList />
      <CalendarFab />
    </div>
  );
}
