import { NotebookText } from "lucide-react";
import type { TDropPayload } from "@/store/tdropSlice";
import { formatPhoneNumber } from "@/lib/format";
import { useLang } from "@/hooks/useLang";
import Avatar from "@/components/Avatar";
import RemoteImage from "@/components/RemoteImage";
import StaticMap from "@/components/apps/maps/saved/StaticMap";
import { useContactAvatar } from "@/hooks/useContactName";
import NotifAppIcon from "@/components/notif/NotifAppIcon";

function NumberAvatar({ number, name }: { number: string; name: string }) {
  const avatar = useContactAvatar(number);
  return <Avatar src={avatar} name={name} className="size-[calc(var(--u)*36)] shrink-0" />;
}

const TEXT = "#ffffff";
const MUTED = "rgba(255,255,255,0.5)";

/** What the TDrop sheet is sending (a person's number, a note, a map point or a gallery item), on the radar's night sky. */
export default function TDropSubject({ share }: { share: TDropPayload }) {
  const lang = useLang();
  return (
    <div className="mt-[calc(var(--u)*14)] flex items-center gap-[calc(var(--u)*10)] rounded-[calc(var(--u)*14)] bg-[rgba(255,255,255,0.06)] px-[calc(var(--u)*12)] py-[calc(var(--u)*10)] shadow-[inset_0_0_0_calc(var(--u)*0.5)_rgba(255,255,255,0.1)]">
      {share.kind === "note" ? (
        <div
          className="flex size-[calc(var(--u)*36)] shrink-0 items-center justify-center rounded-full"
          style={{ background: "linear-gradient(180deg, #FFD60A 0%, #F0A500 100%)" }}
        >
          <NotebookText className="w-[calc(var(--u)*19)] text-white" strokeWidth={2.1} />
        </div>
      ) : share.kind === "media" ? (
        share.mediaType === "video" ? (
          <video src={share.url} muted className="size-[calc(var(--u)*36)] shrink-0 rounded-[calc(var(--u)*8)] object-cover" />
        ) : (
          <RemoteImage personal src={share.url} className="size-[calc(var(--u)*36)] shrink-0 rounded-[calc(var(--u)*8)] object-cover" iconSize={14} />
        )
      ) : share.kind === "app" ? (
        share.image ? (
          <RemoteImage src={share.image} className="size-[calc(var(--u)*36)] shrink-0 rounded-[calc(var(--u)*8)] object-cover" iconSize={14} />
        ) : (
          <NotifAppIcon appId={share.app} size={36} radius={9} />
        )
      ) : share.kind === "location" ? (
        <StaticMap x={share.x} y={share.y} width={36} height={36} zoom={4} pin={16} style="night" className="shrink-0 rounded-full" />
      ) : (
        <NumberAvatar number={share.number} name={share.name} />
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[calc(var(--u)*14)] leading-[calc(var(--u)*19)] font-medium" style={{ color: TEXT }}>
          {share.kind === "note" || share.kind === "app"
            ? share.title
            : share.kind === "location"
              ? share.label || lang("UI_TDROP_LOCATION")
              : share.kind === "media"
                ? lang(share.mediaType === "video" ? "UI_TDROP_VIDEO" : "UI_TDROP_PHOTO")
                : share.name}
        </span>
        <span className="text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)]" style={{ color: MUTED }}>
          {share.kind === "note"
            ? lang("UI_TDROP_NOTE")
            : share.kind === "app"
              ? share.appName
              : share.kind === "location"
              ? lang("UI_TDROP_LOCATION")
              : share.kind === "media"
                ? lang("UI_TDROP_FROM_GALLERY")
                : formatPhoneNumber(share.number)}
        </span>
      </div>
      <span className="shrink-0 text-[calc(var(--u)*11)]" style={{ color: MUTED }}>
        {lang("UI_TDROP_SHARING")}
      </span>
    </div>
  );
}
