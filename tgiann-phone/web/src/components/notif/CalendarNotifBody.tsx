import { Clock, MapPin } from "lucide-react";
import type { PhoneNotification } from "@/store/notifSlice";
import { useCalendarNotifText, type CalendarNotifInfo } from "@/components/notif/calendarNotif";

const FALLBACK_COLOR = "#0a84ff";

interface BodyProps {
  notif: PhoneNotification;
  info: CalendarNotifInfo;
}

/** Lock screen card body of a calendar alert: category color bar, title, when + time range, location. */
export function CalendarCardBody({ notif, info }: BodyProps) {
  const { when, range } = useCalendarNotifText(info);
  return (
    <div className="flex gap-[calc(var(--u)*10)]">
      <span className="w-[calc(var(--u)*3)] shrink-0 self-stretch rounded-full" style={{ background: info.color ?? FALLBACK_COLOR }} />
      <div className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*2)]">
        <p className="truncate text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] font-semibold text-white">{notif.title}</p>
        <p className="flex items-center gap-[calc(var(--u)*5)] text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)] text-[rgba(255,255,255,0.7)]">
          <Clock className="size-[calc(var(--u)*12)] shrink-0" strokeWidth={2.2} />
          <span className="truncate">
            {when && <span className="font-semibold text-white">{when} · </span>}
            {range}
          </span>
        </p>
        {info.location && (
          <p className="flex items-center gap-[calc(var(--u)*5)] text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)] text-[rgba(255,255,255,0.7)]">
            <MapPin className="size-[calc(var(--u)*12)] shrink-0" strokeWidth={2.2} />
            <span className="truncate">{info.location}</span>
          </p>
        )}
      </div>
    </div>
  );
}

/** Pulse banner text of a calendar alert: title, when + time range, location (the banner grows one line for it). */
export function CalendarBannerBody({ notif, info }: BodyProps) {
  const { when, range } = useCalendarNotifText(info);
  return (
    <div className="flex h-full gap-[calc(var(--u)*8)]">
      <span className="my-[calc(var(--u)*2)] w-[calc(var(--u)*3)] shrink-0 rounded-full" style={{ background: info.color ?? FALLBACK_COLOR }} />
      <div className="flex min-w-0 flex-1 flex-col justify-center">
        <p className="truncate text-[calc(var(--u)*13)] leading-[calc(var(--u)*17)] font-semibold text-white">{notif.title}</p>
        <p className="truncate text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)] text-[rgba(255,255,255,0.55)]">
          {when && <span className="font-semibold text-white">{when} · </span>}
          {range}
        </p>
        {info.location && (
          <p className="flex items-center gap-[calc(var(--u)*4)] text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)] text-[rgba(255,255,255,0.55)]">
            <MapPin className="size-[calc(var(--u)*11)] shrink-0" strokeWidth={2.2} />
            <span className="truncate">{info.location}</span>
          </p>
        )}
      </div>
    </div>
  );
}
