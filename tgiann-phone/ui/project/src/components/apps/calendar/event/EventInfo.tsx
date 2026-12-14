import type { ReactNode } from "react";
import { BellRing, Clock, MapPin, Navigation } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import type { CalendarEvent } from "@/types/calendar";
import Avatar from "@/components/Avatar";
import { useCalendarTheme } from "@/components/apps/calendar/calendarTheme";
import { useCategory } from "@/components/apps/calendar/useCalendarData";
import { formatDayTitle, formatRange } from "@/components/apps/calendar/calendarFormat";
import CategoryIcon from "@/components/apps/calendar/CategoryIcon";

function Row({ icon, children, last = false }: { icon: ReactNode; children: ReactNode; last?: boolean }) {
  const t = useCalendarTheme();
  return (
    <div className="flex min-h-[calc(var(--u)*52)] items-center gap-[calc(var(--u)*12)] py-[calc(var(--u)*8)]" style={{ borderBottom: last ? undefined : `1px solid ${t.divider}` }}>
      <span className="flex w-[calc(var(--u)*28)] shrink-0 justify-center" style={{ color: t.muted }}>
        {icon}
      </span>
      <div className="flex min-w-0 flex-1 items-center gap-[calc(var(--u)*8)]">{children}</div>
    </div>
  );
}

const reminderValue = (min: number) => (min % 1440 === 0 ? min / 1440 : min % 60 === 0 ? min / 60 : min);
function reminderKey(min: number) {
  if (min === 0) return "UI_CAL_REMIND_AT_START";
  const one = reminderValue(min) === 1;
  if (min % 1440 === 0) return one ? "UI_CAL_REMIND_DAY" : "UI_CAL_REMIND_DAYS";
  if (min % 60 === 0) return one ? "UI_CAL_REMIND_HOUR" : "UI_CAL_REMIND_HOURS";
  return "UI_CAL_REMIND_MINUTES";
}

/** Date / time, category, location with waypoint, reminder and creator of an event. */
export default function EventInfo({ event, onWaypoint }: { event: CalendarEvent; onWaypoint: () => void }) {
  const t = useCalendarTheme();
  const lang = useLang();
  const category = useCategory(event.category, event.source);
  const icon = "size-[calc(var(--u)*20)]";
  const text = "min-w-0 flex-1 text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-medium break-words";
  const rows: { key: string; node: ReactNode; icon: ReactNode }[] = [
    {
      key: "time",
      icon: <Clock strokeWidth={1.6} className={icon} />,
      node: (
        <div className="flex min-w-0 flex-col">
          <span className={text} style={{ color: t.text }}>{formatDayTitle(event.start)}</span>
          <span className="text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ color: t.muted }}>{formatRange(event)}</span>
        </div>
      ),
    },
    {
      key: "category",
      icon: <CategoryIcon category={category} size={24} />,
      node: <span className={text} style={{ color: t.text }}>{category.label}</span>,
    },
  ];
  if (event.location || event.coords) {
    rows.push({
      key: "location",
      icon: <MapPin strokeWidth={1.6} className={icon} />,
      node: (
        <>
          <span className={text} style={{ color: event.location ? t.text : t.muted }}>{event.location || lang("UI_CAL_MARKED_ON_MAP")}</span>
          {event.coords && (
            <button
              type="button"
              onClick={onWaypoint}
              className="flex shrink-0 cursor-pointer items-center gap-[calc(var(--u)*5)] rounded-full px-[calc(var(--u)*12)] py-[calc(var(--u)*6)] text-[calc(var(--u)*13)] font-semibold outline-none transition duration-150 hover:brightness-110 active:scale-95"
              style={{ background: t.accent, color: t.onAccent, outlineColor: t.text }}
            >
              <Navigation strokeWidth={2} className="size-[calc(var(--u)*14)]" />
              {lang("UI_CAL_SET_WAYPOINT")}
            </button>
          )}
        </>
      ),
    });
  }
  if (event.source === "personal" && event.reminder != null) {
    rows.push({
      key: "reminder",
      icon: <BellRing strokeWidth={1.6} className={icon} />,
      node: <span className={text} style={{ color: t.text }}>{lang(reminderKey(event.reminder), reminderValue(event.reminder))}</span>,
    });
  }
  if (event.source === "public" && event.creatorName) {
    rows.push({
      key: "creator",
      icon: <Avatar src={event.creatorImage} name={event.creatorName} initialSize={11} className="size-[calc(var(--u)*24)]" />,
      node: (
        <div className="flex min-w-0 flex-col">
          <span className="text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)]" style={{ color: t.muted }}>{lang("UI_CAL_CREATED_BY")}</span>
          <span className={text} style={{ color: t.text }}>{event.creatorName}</span>
        </div>
      ),
    });
  }

  return (
    <div className="rounded-[calc(var(--u)*13)] px-[calc(var(--u)*14)]" style={{ background: t.card, boxShadow: t.cardShadow }}>
      {rows.map((r, i) => (
        <Row key={r.key} icon={r.icon} last={i === rows.length - 1}>
          {r.node}
        </Row>
      ))}
    </div>
  );
}
