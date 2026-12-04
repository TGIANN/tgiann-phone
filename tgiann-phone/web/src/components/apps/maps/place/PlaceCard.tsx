import { useMemo } from "react";
import { motion } from "motion/react";
import { X } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { setSelected } from "@/store/mapsSlice";
import type { MapSelection } from "@/types/maps";
import IconButton from "@/components/common/IconButton";
import { useHomeEscape } from "@/components/home/useHomeEscape";
import { distance2d } from "@/lib/maps/crs";
import { formatDistance } from "@/lib/maps/format";
import { usePlaceText } from "@/components/apps/maps/usePlaceText";
import { setMapsUi } from "@/components/apps/maps/mapsUi";
import { startRoute } from "@/components/apps/maps/routeActions";
import { MAPS_ACCENT, type MapsTheme } from "@/components/apps/maps/mapsTheme";
import { savedToPlace, useSavedMatch } from "@/components/apps/maps/saved/savedStore";
import { useSavedPlaceTools } from "@/components/apps/maps/saved/useSavedPlaceTools";
import { savedIcon } from "@/components/apps/maps/saved/placeIcons";
import PlaceBadge from "@/components/apps/maps/map/PlaceBadge";
import PlaceActions from "@/components/apps/maps/place/PlaceActions";
import { useCardDrag } from "@/components/apps/maps/place/useCardDrag";

const CTA_SHADOW = "inset 0 calc(var(--u) * 7.6) calc(var(--u) * 23) rgba(255,255,255,0.25)";

/**
 * Full place card over the map (Figma 36:1854 / 36:1898): name, area, GPS distance, description, Set Route, Save and Share.
 * Closes from the X, Escape or dragging it down (a click on the map moves the pin). A saved place shows its own icon;
 * its Save pill turns into Edit.
 */
export default function PlaceCard({ selection, t }: { selection: MapSelection; t: MapsTheme }) {
  const lang = useLang();
  const anim = useAnim();
  const dispatch = useAppDispatch();
  const saved = useSavedMatch(selection);
  const own = "source" in selection && selection.source === "saved";
  // A saved place opened from the list shows its current name and note (renamed from this card too)
  const shown = useMemo(() => (own && saved ? savedToPlace(saved) : selection), [own, saved, selection]);
  const text = usePlaceText(shown);
  const position = useAppSelector((s) => s.maps.position);
  const route = useAppSelector((s) => s.maps.route);
  const routed = route.active && route.x === selection.x && route.y === selection.y;
  const metres = routed && route.distance !== undefined ? route.distance : position ? distance2d(position, selection) : null;

  const close = () => dispatch(setSelected(null));
  const tools = useSavedPlaceTools(close);
  const drag = useCardDrag(close);

  useHomeEscape(() => {
    if (tools.busy) return false;
    close();
    return true;
  });

  const go = () => {
    if (routed) {
      dispatch(setSelected(null));
      setMapsUi({ routeView: true, following: true });
    } else {
      void startRoute({ x: selection.x, y: selection.y }, text.label);
    }
  };

  const place = "id" in shown ? shown : null;

  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      <motion.div {...anim.mapsCard} className="absolute inset-x-[calc(var(--u)*16)] bottom-[calc(var(--u)*36)]">
        <motion.div
          style={{ y: drag.y }}
          onPanStart={drag.onPanStart}
          onPan={drag.onPan}
          onPanEnd={drag.onPanEnd}
          onClickCapture={drag.onClickCapture}
          className="pointer-events-auto flex flex-col gap-[calc(var(--u)*16)]"
        >
          <div className="relative flex flex-col rounded-[calc(var(--u)*24)] px-[calc(var(--u)*16)] pt-[calc(var(--u)*10)] pb-[calc(var(--u)*16)]" style={{ background: t.sheet, boxShadow: t.panelShadow }}>
            <span aria-hidden className="mx-auto mb-[calc(var(--u)*8)] h-[calc(var(--u)*5)] w-[calc(var(--u)*36)] rounded-full" style={{ background: t.muted, opacity: 0.35 }} />
            <div className="flex items-start gap-[calc(var(--u)*12)]">
              {saved ? <SavedBadge icon={saved.icon} /> : place && <PlaceBadge icon={place.icon} category={place.category} color={place.color} size={40} />}
              <div className="flex min-w-0 flex-1 flex-col">
                <h2 className="truncate text-[calc(var(--u)*18)] leading-[calc(var(--u)*24)] font-semibold" style={{ color: t.text }}>
                  {text.title}
                </h2>
                <p className="mt-[calc(var(--u)*2)] min-h-[calc(var(--u)*18)] truncate text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ color: t.muted }}>
                  {text.subtitle}
                </p>
              </div>
              <IconButton label={lang("UI_MAPS_CLOSE")} size={32} side="top" onClick={close} style={{ background: t.press, color: t.text }}>
                <X className="size-[calc(var(--u)*18)]" strokeWidth={2.2} />
              </IconButton>
            </div>
            {metres !== null && (
              <p className="mt-[calc(var(--u)*12)] border-t py-[calc(var(--u)*12)] text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)] font-medium" style={{ color: t.text, borderColor: t.divider }}>
                {lang("UI_MAPS_GPS_DISTANCE", formatDistance(metres, lang))}
              </p>
            )}
            {text.description && (
              <p className="line-clamp-3 border-t pt-[calc(var(--u)*12)] text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]" style={{ color: t.body, borderColor: t.divider }}>
                {text.description}
              </p>
            )}
            <button
              type="button"
              onClick={go}
              className="mt-[calc(var(--u)*12)] flex h-[calc(var(--u)*46)] w-full cursor-pointer items-center justify-center rounded-full text-[calc(var(--u)*15)] leading-[calc(var(--u)*22)] font-semibold transition duration-150 hover:opacity-90 active:scale-97"
              style={{ background: MAPS_ACCENT, boxShadow: CTA_SHADOW, color: "#ffffff" }}
            >
              {lang(routed ? "UI_MAPS_SHOW_ROUTE" : "UI_MAPS_SET_ROUTE")}
            </button>
          </div>
          <PlaceActions selection={selection} label={text.label} saved={saved} actions={tools.actions} t={t} />
        </motion.div>
      </motion.div>
      {tools.overlays}
    </div>
  );
}

/** A saved place's own icon on its colour, the same bubble the map draws. */
function SavedBadge({ icon }: { icon?: string }) {
  const { icon: Icon, color } = savedIcon(icon);
  return (
    <span className="flex size-[calc(var(--u)*40)] shrink-0 items-center justify-center rounded-full text-white" style={{ background: color }}>
      <Icon className="w-[calc(var(--u)*19)]" strokeWidth={2.2} />
    </span>
  );
}
