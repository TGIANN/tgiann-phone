import { AnimatePresence } from "motion/react";
import { MapPin } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useIsAppPreview } from "@/lib/appPreview";
import { SEA_COLORS } from "@/lib/maps/tiles";
import { useMapsTheme, useMapStyle } from "@/components/apps/maps/mapsTheme";
import { useMapsUi } from "@/components/apps/maps/mapsUi";
import { useMapsBoot } from "@/components/apps/maps/useMapsBoot";
import { useSavedLayer } from "@/components/apps/maps/saved/savedStore";
import MapsMap from "@/components/apps/maps/map/MapsMap";
import BottomNav, { MAPS_NAV_H } from "@/components/apps/maps/BottomNav";
import ExploreTab from "@/components/apps/maps/explore/ExploreTab";
import PlaceCard from "@/components/apps/maps/place/PlaceCard";
import RouteScreen from "@/components/apps/maps/route/RouteScreen";
import SavedTab from "@/components/apps/maps/saved/SavedTab";
import FindTab from "@/components/apps/maps/find/FindTab";

function SavedLayer() {
  useSavedLayer();
  return null;
}

/** Switcher card: the sea colour and a pin instead of a second live map. */
function MapStill() {
  const style = useMapStyle();
  return (
    <div className="absolute inset-0 flex items-center justify-center" style={{ background: SEA_COLORS[style] }}>
      <MapPin className="size-[calc(var(--u)*48)]" color="#ffffff" strokeWidth={1.6} />
    </div>
  );
}

/**
 * Maps: one live map under three tabs (Explore / Saved / Find). The tab slot sits between the top of the
 * screen and the bottom nav with pointer-events off, so the map stays usable; tab panels opt back in.
 * The full place card and the route screen cover the tabs (kept mounted, hidden) and the nav.
 */
export default function MapsApp() {
  const t = useMapsTheme();
  const preview = useIsAppPreview();
  useMapsBoot(preview);
  const tab = useAppSelector((s) => s.maps.tab);
  const selected = useAppSelector((s) => s.maps.selected);
  const routeActive = useAppSelector((s) => s.maps.route.active);
  const placeView = useMapsUi((s) => s.placeView);
  const routeView = useMapsUi((s) => s.routeView);

  const showRoute = routeView && routeActive && !selected;
  const showCard = !!selected && (placeView === "details" || tab !== "explore");
  const covered = showRoute || showCard;

  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: t.bg }}>
      {preview ? <MapStill /> : <MapsMap dark={t.dark} />}
      {!preview && <SavedLayer />}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10" style={{ bottom: `calc(var(--u) * ${MAPS_NAV_H})`, visibility: covered ? "hidden" : undefined }}>
        {tab === "explore" ? <ExploreTab t={t} /> : tab === "saved" ? <SavedTab /> : <FindTab />}
      </div>
      <AnimatePresence>{showCard && selected && <PlaceCard key={`${selected.x}:${selected.y}`} selection={selected} t={t} />}</AnimatePresence>
      <AnimatePresence>{showRoute && <RouteScreen key="route" t={t} />}</AnimatePresence>
      {!covered && <BottomNav t={t} />}
    </div>
  );
}
