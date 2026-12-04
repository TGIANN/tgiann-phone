import { Plus } from "lucide-react";
import { useAppDispatch } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { pushCalendarView } from "@/store/calendarSlice";
import Tooltip from "@/components/Tooltip";
import { useCalendarTheme } from "@/components/apps/calendar/calendarTheme";

/** Floating "+" (Figma 249:1389): opens the editor for a new event on the selected day. */
export default function CalendarFab() {
  const t = useCalendarTheme();
  const lang = useLang();
  const dispatch = useAppDispatch();
  return (
    <div className="absolute right-[calc(var(--u)*24)] bottom-[calc(var(--u)*32)] z-10">
      <Tooltip label={lang("UI_CAL_ADD_EVENT")} side="left">
        <button
          type="button"
          aria-label={lang("UI_CAL_ADD_EVENT")}
          onClick={() => dispatch(pushCalendarView({ name: "editor", key: null }))}
          className="flex size-[calc(var(--u)*48)] cursor-pointer items-center justify-center rounded-full outline-none transition duration-150 hover:brightness-110 active:scale-92"
          style={{ boxShadow: "0 calc(var(--u) * 6) calc(var(--u) * 16) rgba(0,0,0,0.18)", background: t.accent, color: t.onAccent, outlineColor: t.text }}
        >
          <Plus strokeWidth={1.8} className="size-[calc(var(--u)*24)]" />
        </button>
      </Tooltip>
    </div>
  );
}
