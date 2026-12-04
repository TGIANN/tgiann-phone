import { useLang } from "@/hooks/useLang";
import { useStreamerHides } from "@/lib/streamer";
import type { PhoneNotification } from "@/store/notifSlice";
import { getAppMeta } from "@/lib/apps";
import Avatar from "@/components/Avatar";
import NotifTitle from "@/components/NotifTitle";
import { useNotifAvatar } from "@/hooks/useNotifAvatar";
import { CalendarBannerBody } from "@/components/notif/CalendarNotifBody";
import { calendarNotifInfo } from "@/components/notif/calendarNotif";
import NotifAppIcon, { NotifAppBadge } from "@/components/notif/NotifAppIcon";
import { PULSE_SUBTITLE, PULSE_TITLE } from "@/components/pulse/pulseUi";
import { PULSE_BANNER_ICON_R } from "@/components/pulseGeometry";

/** Plain notification: app icon (or person picture with an app badge) beside the title and up to two message lines. */
export default function PlainBanner({ notif }: { notif: PhoneNotification }) {
  const meta = getAppMeta(notif.app);
  const calendar = calendarNotifInfo(notif);
  const avatar = useNotifAvatar(notif);
  const lang = useLang();
  const hidden = useStreamerHides("notifications");

  return (
    <div className="absolute inset-0 flex items-center gap-[calc(var(--u)*10)] p-[calc(var(--u)*22)]">
      {avatar !== undefined && !calendar ? (
        <div className="relative size-[calc(var(--u)*48)] shrink-0">
          <Avatar src={avatar || undefined} name={notif.title} className="size-full" />
          <NotifAppBadge appId={notif.app} size={18} ring={2} ringColor="#000000" className="absolute -bottom-[calc(var(--u)*4)] -right-[calc(var(--u)*4)]" />
        </div>
      ) : (
        <NotifAppIcon appId={notif.app} size={48} radius={PULSE_BANNER_ICON_R} />
      )}
      {calendar ? (
        <div className="h-full min-w-0 flex-1">
          <CalendarBannerBody notif={notif} info={calendar} />
        </div>
      ) : (
        <div className="flex min-w-0 flex-1 flex-col justify-center">
          {!notif.message && <p className={PULSE_SUBTITLE}>{meta.label}</p>}
          <p className={`${PULSE_TITLE} font-semibold`}>
            <NotifTitle notif={notif} />
          </p>
          {notif.message && (
            <p className="line-clamp-2 text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)] tracking-[calc(var(--u)*-0.12)] text-[#a3a3a3]">{hidden ? lang("UI_NOTIF_HIDDEN") : notif.message}</p>
          )}
        </div>
      )}
    </div>
  );
}
