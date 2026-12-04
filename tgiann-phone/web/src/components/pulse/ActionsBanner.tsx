import { useStreamerHides } from "@/lib/streamer";
import type { PhoneNotification } from "@/store/notifSlice";
import { getAppMeta } from "@/lib/apps";
import NotifAppIcon from "@/components/notif/NotifAppIcon";
import { formatPhoneNumber } from "@/lib/format";
import { useLang } from "@/hooks/useLang";
import Avatar from "@/components/Avatar";
import NotifTitle from "@/components/NotifTitle";
import { PULSE_ACTIONS_INNER_R, u } from "@/components/pulseGeometry";
import StaticMap from "@/components/apps/maps/saved/StaticMap";
import { tdropLocationOf } from "@/components/pulse/tdropLocation";
import { PULSE_DARK_BUTTON, PULSE_TITLE } from "@/components/pulse/pulseUi";

const BAND_H = 72;
const PILL =
  "h-[calc(var(--u)*44)] flex-1 cursor-pointer rounded-full text-[calc(var(--u)*15)] font-medium transition duration-150 hover:scale-102 active:scale-98";

interface ActionsBannerProps {
  notif: PhoneNotification;
  onAction: (action: "accept" | "decline") => void;
}

/** Nearby share request: app badge with the sender's picture, description beside it, a preview card on the right, Decline / Accept below. */
export default function ActionsBanner({ notif, onAction }: ActionsBannerProps) {
  const lang = useLang();
  const hidden = useStreamerHides("notifications");
  const meta = getAppMeta(notif.app);
  const subtitle = notif.detail?.subtitle;
  const location = tdropLocationOf(notif.clickData);

  return (
    <div className="absolute inset-0 flex flex-col gap-[calc(var(--u)*12)] p-[calc(var(--u)*14)]">
      <div className="flex items-center gap-[calc(var(--u)*10)]" style={{ height: u(BAND_H) }}>
        <div className="relative size-[calc(var(--u)*48)] shrink-0">
          <NotifAppIcon appId={notif.app} size={48} radius={PULSE_ACTIONS_INNER_R} />
          {notif.avatarUrl !== undefined && (
            <Avatar
              src={notif.avatarUrl || undefined}
              name={notif.title}
              initialSize={8}
              className="absolute -bottom-[calc(var(--u)*4)] -right-[calc(var(--u)*4)] size-[calc(var(--u)*20)] border-[calc(var(--u)*2)] border-black"
            />
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-[calc(var(--u)*2)]">
          <p className={`${PULSE_TITLE} font-semibold`}>{meta.label}</p>
          <p className="line-clamp-2 text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)] tracking-[calc(var(--u)*-0.12)] text-[#a3a3a3]">
            <NotifTitle notif={notif} /> {hidden ? lang("UI_NOTIF_HIDDEN") : notif.message}
          </p>
        </div>
        {notif.detail && (
          <div
            className="flex w-[calc(var(--u)*96)] shrink-0 flex-col items-center justify-center gap-[calc(var(--u)*3)] px-[calc(var(--u)*6)]"
            style={{ height: u(BAND_H), background: "#1c1c1e", borderRadius: u(PULSE_ACTIONS_INNER_R) }}
          >
            {location ? (
              <StaticMap x={location.x} y={location.y} width={84} height={30} zoom={4} pin={14} style="night" className="shrink-0 rounded-[calc(var(--u)*8)]" />
            ) : (
              <Avatar name={notif.detail.title} initialSize={10} className="size-[calc(var(--u)*24)]" />
            )}
            <span className="w-full truncate text-center text-[calc(var(--u)*10)] leading-[calc(var(--u)*13)] font-medium text-white">{notif.detail.title}</span>
            {subtitle && (
              <span className="w-full truncate text-center text-[calc(var(--u)*9)] leading-[calc(var(--u)*11)] text-[#a3a3a3]">
                {/^\d{7,15}$/.test(subtitle) ? formatPhoneNumber(subtitle) : subtitle}
              </span>
            )}
          </div>
        )}
      </div>
      <div className="flex gap-[calc(var(--u)*12)]">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onAction("decline");
          }}
          className={`${PILL} text-white`}
          style={{ background: PULSE_DARK_BUTTON }}
        >
          {lang("UI_NOTIF_DECLINE")}
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onAction("accept");
          }}
          className={`${PILL} bg-white text-black`}
        >
          {lang("UI_NOTIF_ACCEPT")}
        </button>
      </div>
    </div>
  );
}
