import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import { MapPinned } from "lucide-react";
import type { MapPlace, MapPoint } from "@/types/maps";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { categoryLangKey, placeCategory, presentCategories } from "@/lib/maps/placeIcons";
import VirtualList from "@/components/VirtualList";
import EmptyState from "@/components/common/EmptyState";
import { useFindTheme } from "@/components/apps/maps/find/findTheme";
import { distanceBetween } from "@/components/apps/maps/find/findFormat";
import { refreshPlaces } from "@/components/apps/maps/useMapsBoot";
import { PLACE_ROW_H } from "@/components/apps/maps/saved/PlaceRow";
import PlaceListRow from "@/components/apps/maps/saved/PlaceListRow";
import CategoryChips from "@/components/apps/maps/saved/CategoryChips";
import { useRowEnter } from "@/components/apps/maps/saved/useRowEnter";

/** Metres the distance origin snaps to: order and labels follow the player without re-rendering every tick. */
const ORDER_STEP = 100;
const LABEL_STEP = 25;

const snap = (me: MapPoint | null, step: number) => (me ? `${Math.round(me.x / step)}:${Math.round(me.y / step)}` : "");
const unsnap = (cell: string, step: number): MapPoint | null => {
  if (!cell) return null;
  const [x, y] = cell.split(":").map(Number);
  return { x: x * step, y: y * step };
};

interface RowsProps {
  places: MapPlace[];
  from: MapPoint | null;
  label: (category: string) => string;
  onOpen: (place: MapPlace) => void;
}

/** The filtered list; remounted per filter so the rows rise in again. */
function PlacesRows({ places, from, label, onOpen }: RowsProps) {
  const t = useFindTheme();
  const lang = useLang();
  const enter = useRowEnter();
  const renderItem = useCallback(
    (place: MapPlace, index: number) => (
      <motion.div {...enter(index)}>
        <PlaceListRow place={place} categoryLabel={label(placeCategory(place.category))} from={from} onOpen={onOpen} />
      </motion.div>
    ),
    [enter, label, from, onOpen]
  );

  return (
    <VirtualList
      items={places}
      estimateSize={PLACE_ROW_H}
      paddingEnd={12}
      getItemKey={(p) => p.id}
      renderItem={renderItem}
      empty={<EmptyState icon={MapPinned} theme={t.empty} size="md" title={lang("UI_MAPS_PLACES_EMPTY")} className="pt-[calc(var(--u)*40)]" />}
      className="min-h-0 flex-1 px-[calc(var(--u)*6)]"
    />
  );
}

/** Server places (game blips, script pins) by category, nearest first. Showing the list asks the client for fresh places. */
export default function PlacesList({ onOpen }: { onOpen: (place: MapPlace) => void }) {
  const lang = useLang();
  const places = useAppSelector((s) => s.maps.places);
  const me = useAppSelector((s) => s.maps.position);
  const [category, setCategory] = useState<string | null>(null);

  useEffect(() => {
    refreshPlaces();
  }, []);

  const categories = useMemo(() => presentCategories(places), [places]);
  const active = category && categories.includes(category) ? category : null;
  const orderCell = snap(me, ORDER_STEP);
  const labelCell = snap(me, LABEL_STEP);
  const from = useMemo(() => unsnap(labelCell, LABEL_STEP), [labelCell]);

  const shown = useMemo(() => {
    const list = active ? places.filter((p) => placeCategory(p.category) === active) : places;
    const origin = unsnap(orderCell, ORDER_STEP);
    if (!origin) return [...list].sort((a, b) => a.name.localeCompare(b.name));
    return [...list].sort((a, b) => distanceBetween(origin, a) - distanceBetween(origin, b));
  }, [places, active, orderCell]);

  const label = useCallback(
    (c: string) => {
      const text = lang(categoryLangKey(c));
      return text.startsWith("[") ? c : text;
    },
    [lang]
  );

  return (
    <div className="absolute inset-0 flex flex-col">
      {categories.length > 1 && <CategoryChips categories={categories} value={active} onChange={setCategory} label={label} />}
      <PlacesRows key={active ?? "all"} places={shown} from={from} label={label} onOpen={onOpen} />
    </div>
  );
}
