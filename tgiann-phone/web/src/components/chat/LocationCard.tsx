import { useStreamerHides } from "@/lib/streamer";
import type { CSSProperties } from "react";
import { MapPin } from "lucide-react";
import { useAppDispatch } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { useMapStyle } from "@/components/apps/maps/mapsTheme";
import StaticMap from "@/components/apps/maps/saved/StaticMap";
import { openMapsAt } from "@/components/apps/maps/saved/openMapsAt";
import type { ChatLocation } from "@/components/chat/chatLocation";

interface LocationCardProps {
  location: ChatLocation;
  cardStyle: CSSProperties;
  mutedColor: string;
}

const W = 230;
const MAP_H = 124;

/** Shared map point: a still map around the pin, the label under it; a tap opens Maps there. */
export default function LocationCard({ location, cardStyle, mutedColor }: LocationCardProps) {
  const dispatch = useAppDispatch();
  const hideLocation = useStreamerHides("location");
  const lang = useLang();
  const style = useMapStyle();

  return (
    <button
      type="button"
      onClick={() => openMapsAt(dispatch, location)}
      className="block cursor-pointer overflow-hidden text-left transition duration-150 hover:brightness-105 active:scale-98"
      style={{ ...cardStyle, width: `calc(var(--u) * ${W})` }}
    >
      <StaticMap x={location.x} y={location.y} width={W} height={MAP_H} style={style} />
      <span className="flex items-center gap-[calc(var(--u)*8)] px-[calc(var(--u)*12)] py-[calc(var(--u)*10)]">
        <MapPin className="w-[calc(var(--u)*15)] shrink-0" strokeWidth={2.2} />
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-[calc(var(--u)*14)] leading-[calc(var(--u)*19)] font-medium">{hideLocation ? lang("UI_STREAMER_HIDDEN_LOCATION") : location.label || lang("UI_MSG_LOCATION")}</span>
          <span className="text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)]" style={{ color: mutedColor }}>
            {lang("UI_MSG_OPEN_IN_MAPS")}
          </span>
        </span>
      </span>
    </button>
  );
}
