import { useState } from "react";
import { motion } from "motion/react";
import { MapPin, Pencil, Share2, Star, X } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { setSelected } from "@/store/mapsSlice";
import type { MapSelection } from "@/types/maps";
import { distance2d } from "@/lib/maps/crs";
import { formatDistance } from "@/lib/maps/format";
import IconButton from "@/components/common/IconButton";
import { usePlaceText } from "@/components/apps/maps/usePlaceText";
import { setMapsUi } from "@/components/apps/maps/mapsUi";
import { startRoute } from "@/components/apps/maps/routeActions";
import { useHomeEscape } from "@/components/home/useHomeEscape";
import PlaceBadge from "@/components/apps/maps/map/PlaceBadge";
import ShareSheet from "@/components/apps/maps/place/ShareSheet";
import { useCardDrag } from "@/components/apps/maps/place/useCardDrag";
import { useSavedMatch } from "@/components/apps/maps/saved/savedStore";
import { savedIcon } from "@/components/apps/maps/saved/placeIcons";
import { useSavedPlaceTools } from "@/components/apps/maps/saved/useSavedPlaceTools";
import { MAPS_ACCENT, type MapsTheme } from "@/components/apps/maps/mapsTheme";

const CTA_SHADOW = "inset 0 calc(var(--u) * 4) calc(var(--u) * 12) rgba(255,255,255,0.25)";

/**
 * Small place card over the map after a marker tap (Figma 36:2106): tapping its title opens the full card.
 * Set Route, Save (Edit for a saved place) and Share; the X, Escape or a drag down close it.
 */
export default function PreviewCard({ selection, t }: { selection: MapSelection; t: MapsTheme }) {
  const lang = useLang();
  const anim = useAnim();
  const dispatch = useAppDispatch();
  const text = usePlaceText(selection);
  const position = useAppSelector((s) => s.maps.position);
  const saved = useSavedMatch(selection);
  const [sharing, setSharing] = useState(false);
  const close = () => dispatch(setSelected(null));
  const tools = useSavedPlaceTools(close);
  const drag = useCardDrag(close);
  const place = "id" in selection ? selection : null;
  const own = saved ? savedIcon(saved.icon) : null;

  useHomeEscape(() => {
    if (tools.busy) return false;
    if (sharing) setSharing(false);
    else close();
    return true;
  });

  const tool = { size: 36, side: "top" as const, bg: t.press, color: t.text };

  return (
    <>
      <motion.div {...anim.mapsPreview} className="absolute bottom-[calc(var(--u)*60)] left-[calc(var(--u)*16)] w-[calc(var(--u)*248)] origin-bottom-left">
        <motion.div
          style={{ y: drag.y, background: t.sheet, boxShadow: t.panelShadow }}
          onPanStart={drag.onPanStart}
          onPan={drag.onPan}
          onPanEnd={drag.onPanEnd}
          onClickCapture={drag.onClickCapture}
          className="pointer-events-auto flex flex-col rounded-[calc(var(--u)*24)] p-[calc(var(--u)*16)] pt-[calc(var(--u)*14)]"
        >
          <div className="flex items-start gap-[calc(var(--u)*6)]">
            <button type="button" onClick={() => setMapsUi({ placeView: "details" })} className="flex min-w-0 flex-1 cursor-pointer flex-col items-start text-left transition duration-150 hover:opacity-75">
              <span className="flex max-w-full items-center gap-[calc(var(--u)*8)]">
                {own ? (
                  <span className="flex size-[calc(var(--u)*22)] shrink-0 items-center justify-center rounded-full text-white" style={{ background: own.color }}>
                    <own.icon className="w-[calc(var(--u)*12)]" strokeWidth={2.4} />
                  </span>
                ) : place ? (
                  <PlaceBadge icon={place.icon} category={place.category} color={place.color} size={22} />
                ) : (
                  <MapPin className="size-[calc(var(--u)*20)] shrink-0" color={t.text} strokeWidth={1.8} />
                )}
                <span className="truncate text-[calc(var(--u)*16)] leading-[calc(var(--u)*22)] font-semibold" style={{ color: t.text }}>
                  {text.title}
                </span>
              </span>
              <span className="mt-[calc(var(--u)*6)] min-h-[calc(var(--u)*18)] max-w-full truncate pl-[calc(var(--u)*30)] text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ color: t.muted }}>
                {text.subtitle}
              </span>
            </button>
            <IconButton label={lang("UI_MAPS_CLOSE")} size={28} side="top" onClick={close} style={{ background: t.press, color: t.text }}>
              <X className="size-[calc(var(--u)*15)]" strokeWidth={2.4} />
            </IconButton>
          </div>
          {position && (
            <p className="mt-[calc(var(--u)*10)] border-t pt-[calc(var(--u)*10)] pl-[calc(var(--u)*30)] text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)] font-medium" style={{ color: t.text, borderColor: t.divider }}>
              {lang("UI_MAPS_GPS_DISTANCE", formatDistance(distance2d(position, selection), lang))}
            </p>
          )}
          <div className="mt-[calc(var(--u)*12)] flex items-center gap-[calc(var(--u)*6)]">
            <button
              type="button"
              onClick={() => void startRoute({ x: selection.x, y: selection.y }, text.label)}
              className="flex h-[calc(var(--u)*36)] min-w-0 flex-1 cursor-pointer items-center justify-center truncate rounded-full px-[calc(var(--u)*14)] text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] font-medium transition duration-150 hover:opacity-90 active:scale-96"
              style={{ background: MAPS_ACCENT, boxShadow: CTA_SHADOW, color: "#ffffff" }}
            >
              {lang("UI_MAPS_SET_ROUTE")}
            </button>
            {saved ? (
              <IconButton label={lang("UI_MAPS_EDIT_HINT")} {...tool} onClick={() => tools.actions.edit(saved)}>
                <Pencil className="size-[calc(var(--u)*16)]" strokeWidth={2} />
              </IconButton>
            ) : (
              <IconButton label={lang("UI_MAPS_SAVE_HINT")} {...tool} onClick={() => tools.actions.create(selection, text.label)}>
                <Star className="size-[calc(var(--u)*17)]" strokeWidth={1.9} />
              </IconButton>
            )}
            <IconButton label={lang("UI_MAPS_SHARE")} {...tool} onClick={() => setSharing(true)}>
              <Share2 className="size-[calc(var(--u)*16)]" strokeWidth={1.9} />
            </IconButton>
          </div>
        </motion.div>
      </motion.div>
      <ShareSheet open={sharing} point={selection} label={text.label} onClose={() => setSharing(false)} />
      {tools.overlays}
    </>
  );
}
