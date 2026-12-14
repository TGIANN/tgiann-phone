import { useCallback, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Flag, MapPinned } from "lucide-react";
import type { MapPlace, SavedPlace } from "@/types/maps";
import { useAppDispatch } from "@/app/hooks";
import { focusMap, setSelected } from "@/store/mapsSlice";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import Segmented from "@/components/common/Segmented";
import MapsPanel from "@/components/apps/maps/find/MapsPanel";
import { useFindTheme } from "@/components/apps/maps/find/findTheme";
import { savedToPlace, useSavedLayer, useSavedPlaces } from "@/components/apps/maps/saved/savedStore";
import { useSavedPlaceTools } from "@/components/apps/maps/saved/useSavedPlaceTools";
import SavedList from "@/components/apps/maps/saved/SavedList";
import PlacesList from "@/components/apps/maps/saved/PlacesList";

type View = "saved" | "places";
const ORDER: View[] = ["saved", "places"];

/** Saved tab: the account's saved places and the server's places by category; a tap focuses the map and opens the place card. */
export default function SavedTab() {
  const t = useFindTheme();
  const lang = useLang();
  const anim = useAnim();
  const dispatch = useAppDispatch();
  const saved = useSavedPlaces();
  const tools = useSavedPlaceTools();
  const [view, setView] = useState<{ current: View; dir: number }>({ current: "saved", dir: 1 });
  useSavedLayer();

  const pick = (next: View) => setView((v) => (v.current === next ? v : { current: next, dir: ORDER.indexOf(next) > ORDER.indexOf(v.current) ? 1 : -1 }));

  const open = useCallback(
    (place: MapPlace) => {
      dispatch(setSelected(place));
      dispatch(focusMap({ x: place.x, y: place.y, zoom: 5 }));
    },
    [dispatch]
  );
  const openSaved = useCallback((place: SavedPlace) => open(savedToPlace(place)), [open]);

  return (
    <div className="pointer-events-none absolute inset-0">
      <MapsPanel
        header={
          <Segmented
            value={view.current}
            onChange={pick}
            size="sm"
            theme={t.segmented}
            options={[
              { value: "saved", label: lang("UI_MAPS_SAVED"), icon: Flag },
              { value: "places", label: lang("UI_MAPS_PLACES"), icon: MapPinned },
            ]}
          />
        }
      >
        <AnimatePresence initial={false} custom={view.dir}>
          <motion.div key={view.current} custom={view.dir} {...anim.mapsPane} className="absolute inset-0">
            {view.current === "saved" ? <SavedList places={saved.places} loaded={saved.loaded} onOpen={openSaved} actions={tools.actions} /> : <PlacesList onOpen={open} />}
          </motion.div>
        </AnimatePresence>
      </MapsPanel>
      {tools.overlays}
    </div>
  );
}
