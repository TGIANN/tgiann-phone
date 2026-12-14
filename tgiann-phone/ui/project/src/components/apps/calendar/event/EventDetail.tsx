import { useState } from "react";
import { CalendarX } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import RemoteImage from "@/components/RemoteImage";
import Dialog from "@/components/Dialog";
import EmptyState from "@/components/common/EmptyState";
import { ScrollEdgeHeader } from "@/components/ScrollEdge";
import { useScrollEdge } from "@/components/useScrollEdge";
import { useCalendarTheme } from "@/components/apps/calendar/calendarTheme";
import { useEnsureMonths } from "@/components/apps/calendar/useCalendarData";
import EventHeader from "@/components/apps/calendar/event/EventHeader";
import EventInfo from "@/components/apps/calendar/event/EventInfo";
import EventActions from "@/components/apps/calendar/event/EventActions";
import MiniMarkdown from "@/components/apps/calendar/event/MiniMarkdown";
import { useEventActions } from "@/components/apps/calendar/event/useEventActions";

/** Event screen (Figma 918:9567, scaled to 390): header with the day range, public image, details, description and actions. */
export default function EventDetail({ eventKey }: { eventKey: string }) {
  const t = useCalendarTheme();
  const lang = useLang();
  const live = useAppSelector((s) => s.calendar.events[eventKey]);
  const [kept, setKept] = useState(live);
  if (live && live !== kept) setKept(live);
  const event = live ?? kept;
  const selected = useAppSelector((s) => s.calendar.selectedDate);
  useEnsureMonths(event?.start ?? selected);
  const actions = useEventActions(event);
  const edge = useScrollEdge(eventKey);
  const pending = event?.source === "public" && !event.approved;

  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: t.bg }}>
      <ScrollEdgeHeader dimRef={edge.dimRef} titleRef={edge.titleRef} bg={t.bg} color={t.text} />
      <div onScroll={edge.onScroll} className="ph-scroll absolute inset-0 overflow-y-auto px-[calc(var(--u)*16)] pt-[calc(var(--u)*60)] pb-[calc(var(--u)*40)]">
        <EventHeader event={event} />
        {!event ? (
          <EmptyState icon={CalendarX} size="md" theme={{ chip: t.card, text: t.text, muted: t.muted }} title={lang("UI_CAL_EVENT_NOT_FOUND")} className="pt-[calc(var(--u)*80)]" />
        ) : (
          <div className="mt-[calc(var(--u)*18)] flex flex-col gap-[calc(var(--u)*18)]">
            {pending && (
              <div className="rounded-[calc(var(--u)*12)] px-[calc(var(--u)*14)] py-[calc(var(--u)*10)] text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)] font-medium" style={{ color: t.warning, border: `1px solid ${t.warning}` }}>
                {lang("UI_CAL_PENDING_NOTE")}
              </div>
            )}
            {event.source === "public" && event.image && (
              <RemoteImage src={event.image} className="h-[calc(var(--u)*296)] w-full rounded-[calc(var(--u)*13)] object-cover" fallbackClassName="h-[calc(var(--u)*296)] w-full rounded-[calc(var(--u)*13)]" />
            )}
            <EventInfo event={event} onWaypoint={actions.waypoint} />
            {event.description.trim() !== "" && (
              <div className="flex flex-col gap-[calc(var(--u)*12)]">
                <p className="text-[calc(var(--u)*15)] leading-none font-medium uppercase" style={{ color: t.muted }}>
                  {lang("UI_CAL_DESCRIPTION")}
                </p>
                {event.source === "public" ? (
                  <MiniMarkdown text={event.description} className="text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] font-medium" color={t.muted} strong={t.text} />
                ) : (
                  <p className="text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] font-medium break-words whitespace-pre-wrap" style={{ color: t.muted }}>
                    {event.description}
                  </p>
                )}
              </div>
            )}
            <EventActions actions={actions} />
          </div>
        )}
      </div>
      <Dialog
        open={actions.confirmDelete}
        theme="calendar"
        title={lang("UI_CAL_DELETE_TITLE")}
        message={lang("UI_CAL_DELETE_MSG")}
        onClose={actions.cancelDelete}
        actions={[
          { label: lang("UI_CAL_CANCEL"), onPress: actions.cancelDelete },
          { label: lang("UI_CAL_DELETE"), onPress: actions.remove, danger: true, bold: true },
        ]}
      />
      <Dialog open={actions.error !== null} theme="calendar" title={lang("UI_CAL_ERROR_TITLE")} message={actions.error ? lang(actions.error) : ""} onClose={actions.clearError} actions={[{ label: lang("UI_CAL_OK"), onPress: actions.clearError, bold: true }]} />
    </div>
  );
}
