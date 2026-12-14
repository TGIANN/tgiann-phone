import { useCallback, useMemo, useState } from "react";
import { motion } from "motion/react";
import { SearchX } from "lucide-react";
import { useStore } from "react-redux";
import type { RootState } from "@/app/store";
import { useAppSelector } from "@/app/hooks";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import VirtualList from "@/components/VirtualList";
import EmptyState from "@/components/common/EmptyState";
import { searchMaps, type SearchResult } from "@/lib/maps/search";
import { categoryLangKey } from "@/lib/maps/placeIcons";
import type { MapsTheme } from "@/components/apps/maps/mapsTheme";
import ResultRow, { RESULT_ROW_H } from "@/components/apps/maps/explore/ResultRow";

const EMPTY: never[] = [];

/** Results on the solid search screen under the search bar: places, saved places and postals; nearby places while the query is empty. */
export default function SearchResults({ query, t, onPick }: { query: string; t: MapsTheme; onPick: (result: SearchResult) => void }) {
  const lang = useLang();
  const anim = useAnim();
  const store = useStore<RootState>();
  const places = useAppSelector((s) => s.maps.places);
  const postals = useAppSelector((s) => s.maps.postals);
  const saved = useAppSelector((s) => s.maps.markers.saved) ?? EMPTY;
  // Distances from where the search opened: rows do not re-render on every position tick
  const [from] = useState(() => store.getState().maps.position);

  const results = useMemo(
    () => searchMaps(query, { places, saved, postals, from, categoryLabel: (category) => lang(categoryLangKey(category)) }),
    [query, places, saved, postals, from, lang]
  );
  const renderItem = useCallback((result: SearchResult) => <ResultRow result={result} t={t} onPick={onPick} />, [t, onPick]);

  return (
    <motion.div {...anim.mapsResults} className="pointer-events-auto absolute inset-x-0 top-[calc(var(--u)*116)] bottom-0 flex flex-col border-t" style={{ borderColor: t.divider }}>
      <p className="shrink-0 px-[calc(var(--u)*20)] pt-[calc(var(--u)*14)] pb-[calc(var(--u)*4)] text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)] font-semibold" style={{ color: t.muted }}>
        {lang(query.trim() ? "UI_MAPS_RESULTS" : "UI_MAPS_NEARBY")}
      </p>
      <VirtualList
        items={results}
        renderItem={renderItem}
        estimateSize={RESULT_ROW_H}
        getItemKey={(result) => result.key}
        paddingStart={2}
        paddingEnd={8}
        className="min-h-0 flex-1 px-[calc(var(--u)*10)]"
        empty={<EmptyState icon={SearchX} size="md" theme={{ chip: t.press, text: t.text, muted: t.muted }} title={lang("UI_MAPS_NO_RESULTS")} desc={lang("UI_MAPS_NO_RESULTS_HINT")} className="pt-[calc(var(--u)*40)]" />}
      />
    </motion.div>
  );
}
