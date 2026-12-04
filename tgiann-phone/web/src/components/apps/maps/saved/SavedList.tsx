import { useCallback } from "react";
import { motion } from "motion/react";
import { Flag } from "lucide-react";
import type { SavedPlace } from "@/types/maps";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { formatDistance } from "@/lib/maps/format";
import VirtualList from "@/components/VirtualList";
import EmptyState from "@/components/common/EmptyState";
import { useFindTheme } from "@/components/apps/maps/find/findTheme";
import { distanceBetween, nearestPostal } from "@/components/apps/maps/find/findFormat";
import { PLACE_ROW_H } from "@/components/apps/maps/saved/PlaceRow";
import SavedRow from "@/components/apps/maps/saved/SavedRow";
import { useRowEnter } from "@/components/apps/maps/saved/useRowEnter";
import type { SavedPlaceActions } from "@/components/apps/maps/saved/useSavedPlaceTools";

interface SavedListProps {
  places: SavedPlace[];
  loaded: boolean;
  onOpen: (place: SavedPlace) => void;
  actions: SavedPlaceActions;
}

/** The account's saved places, newest first; each row carries Edit / Delete buttons. */
export default function SavedList({ places, loaded, onOpen, actions }: SavedListProps) {
  const t = useFindTheme();
  const lang = useLang();
  const me = useAppSelector((s) => s.maps.position);
  const postals = useAppSelector((s) => s.maps.postals);
  const enter = useRowEnter();

  const renderItem = useCallback(
    (place: SavedPlace, index: number) => {
      const postal = place.note ? null : nearestPostal(postals, place);
      const detail = place.note || [postal ? lang("UI_MAPS_POSTAL", postal) : null, me ? formatDistance(distanceBetween(me, place), lang) : null].filter(Boolean).join(" · ");
      return (
        <motion.div {...enter(index)}>
          <SavedRow place={place} detail={detail} actions={actions} onOpen={onOpen} />
        </motion.div>
      );
    },
    [postals, me, lang, enter, actions, onOpen]
  );

  return (
    <VirtualList
      items={places}
      estimateSize={PLACE_ROW_H}
      paddingEnd={12}
      loading={!loaded}
      getItemKey={(p) => p.id}
      renderItem={renderItem}
      empty={<EmptyState icon={Flag} theme={t.empty} size="md" title={lang("UI_MAPS_SAVED_EMPTY")} desc={lang("UI_MAPS_SAVED_EMPTY_DESC")} className="pt-[calc(var(--u)*40)]" />}
      className="absolute inset-0 px-[calc(var(--u)*6)]"
    />
  );
}
