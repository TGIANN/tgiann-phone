import { LocateFixed, Minus, Navigation2, Plus } from "lucide-react";
import { useStore } from "react-redux";
import type { RootState } from "@/app/store";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import IconButton from "@/components/common/IconButton";
import Tooltip from "@/components/Tooltip";
import { gameZoom, showPoint } from "@/lib/maps/view";
import { DEFAULT_ZOOM } from "@/lib/maps/crs";
import { mapsMap, setMapsUi, useMapsUi } from "@/components/apps/maps/mapsUi";
import { MAPS_ACCENT, type MapsTheme } from "@/components/apps/maps/mapsTheme";

const HALF = "flex h-[calc(var(--u)*44)] w-full cursor-pointer items-center justify-center transition duration-150 hover:opacity-70 active:scale-90";

/** Right-hand map controls (Figma 36:2094): zoom pair, show my location, follow me. */
export default function MapControls({ t }: { t: MapsTheme }) {
  const lang = useLang();
  const store = useStore<RootState>();
  const following = useMapsUi((s) => s.following);
  const hasPosition = useAppSelector((s) => s.maps.position !== null);

  const locate = () => {
    const map = mapsMap.current;
    const position = store.getState().maps.position;
    if (!map || !position) return;
    setMapsUi({ following: false });
    showPoint(map, position, Math.max(gameZoom(map), DEFAULT_ZOOM));
  };

  const surface = { background: t.control, boxShadow: t.panelShadow, color: t.text };

  return (
    <div className="pointer-events-auto flex w-[calc(var(--u)*40)] flex-col items-center gap-[calc(var(--u)*12)]">
      <div className="flex w-full flex-col items-center overflow-hidden rounded-[calc(var(--u)*24)]" style={{ background: t.panel, boxShadow: t.panelShadow, color: t.text }}>
        <Tooltip label={lang("UI_MAPS_ZOOM_IN")} side="left" className="flex w-full">
          <button type="button" aria-label={lang("UI_MAPS_ZOOM_IN")} className={HALF} onClick={() => mapsMap.current?.zoomIn()}>
            <Plus className="size-[calc(var(--u)*20)]" strokeWidth={1.8} />
          </button>
        </Tooltip>
        <span className="h-px w-[calc(var(--u)*38)]" style={{ background: t.divider }} />
        <Tooltip label={lang("UI_MAPS_ZOOM_OUT")} side="left" className="flex w-full">
          <button type="button" aria-label={lang("UI_MAPS_ZOOM_OUT")} className={HALF} onClick={() => mapsMap.current?.zoomOut()}>
            <Minus className="size-[calc(var(--u)*20)]" strokeWidth={1.8} />
          </button>
        </Tooltip>
      </div>
      <IconButton label={lang("UI_MAPS_RECENTER")} side="left" size={40} disabled={!hasPosition} onClick={locate} style={surface}>
        <LocateFixed className="size-[calc(var(--u)*20)]" strokeWidth={1.8} />
      </IconButton>
      <IconButton
        label={lang(following ? "UI_MAPS_FOLLOW_OFF" : "UI_MAPS_FOLLOW")}
        side="left"
        size={40}
        disabled={!hasPosition}
        aria-pressed={following}
        onClick={() => setMapsUi({ following: !following })}
        style={{ ...surface, color: following ? MAPS_ACCENT : t.text }}
      >
        <Navigation2 className="size-[calc(var(--u)*20)]" strokeWidth={1.8} fill={following ? MAPS_ACCENT : "none"} />
      </IconButton>
    </div>
  );
}
