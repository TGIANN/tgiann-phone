import { useCallback, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { focusMap, setSelected } from "@/store/mapsSlice";
import type { SearchResult } from "@/lib/maps/search";
import { useHomeEscape } from "@/components/home/useHomeEscape";
import { setMapsUi, useMapsUi } from "@/components/apps/maps/mapsUi";
import type { MapsTheme } from "@/components/apps/maps/mapsTheme";
import MapControls from "@/components/apps/maps/controls/MapControls";
import SearchHeader from "@/components/apps/maps/explore/SearchHeader";
import SearchResults from "@/components/apps/maps/explore/SearchResults";
import PreviewCard from "@/components/apps/maps/explore/PreviewCard";
import RoutePill from "@/components/apps/maps/explore/RoutePill";
import PinHint from "@/components/apps/maps/explore/PinHint";
import { usePinHintSeen } from "@/components/apps/maps/pinHint";

const RESULT_ZOOM = 5;

/** Explore tab over the map (Figma 36:2064): search bar with the settings button, the solid search screen, map controls, small place card, route pill. */
export default function ExploreTab({ t }: { t: MapsTheme }) {
  const lang = useLang();
  const anim = useAnim();
  const dispatch = useAppDispatch();
  const selected = useAppSelector((s) => s.maps.selected);
  const routeActive = useAppSelector((s) => s.maps.route.active);
  const placeView = useMapsUi((s) => s.placeView);
  const [hintSeen] = usePinHintSeen();
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const stopSearch = () => {
    setSearching(false);
    setQuery("");
    inputRef.current?.blur();
  };

  // Escape with the focus outside the field (the field handles its own)
  useHomeEscape(() => {
    if (!searching) return false;
    stopSearch();
    return true;
  });

  const pick = useCallback(
    (result: SearchResult) => {
      setSearching(false);
      setQuery("");
      inputRef.current?.blur();
      setMapsUi({ placeView: "details" });
      dispatch(setSelected(result.place ?? { x: result.x, y: result.y, label: result.kind === "postal" ? lang("UI_MAPS_POSTAL", result.name) : result.name }));
      dispatch(focusMap({ x: result.x, y: result.y, zoom: RESULT_ZOOM }));
    },
    [dispatch, lang]
  );

  return (
    <div className="absolute inset-0">
      <AnimatePresence>{searching && <motion.div key="search-bg" {...anim.mapsSearchBg} className="pointer-events-auto absolute inset-0" style={{ background: t.sheet }} />}</AnimatePresence>

      <SearchHeader t={t} query={query} onQuery={setQuery} searching={searching} onFocus={() => setSearching(true)} onCancel={stopSearch} inputRef={inputRef} />

      <AnimatePresence>{searching && <SearchResults key="results" query={query} t={t} onPick={pick} />}</AnimatePresence>

      <AnimatePresence>{!searching && routeActive && <RoutePill key="route" t={t} />}</AnimatePresence>

      {!searching && (
        <div className="absolute right-[calc(var(--u)*16)] bottom-[calc(var(--u)*60)]">
          <MapControls t={t} />
        </div>
      )}

      <AnimatePresence>{!searching && !selected && !routeActive && !hintSeen && <PinHint key="pin-hint" t={t} />}</AnimatePresence>

      <AnimatePresence>{!searching && selected && placeView === "preview" && <PreviewCard key={`${selected.x}:${selected.y}`} selection={selected} t={t} />}</AnimatePresence>
    </div>
  );
}
