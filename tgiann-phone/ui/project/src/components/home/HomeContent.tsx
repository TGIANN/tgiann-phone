import { useDeferredValue } from "react";
import { motion, type MotionValue } from "motion/react";
import type { HomeItem } from "@/lib/homeLayout";
import { SEARCH_TOP } from "@/lib/homeGeometry";
import HomePager from "@/components/home/HomePager";
import Dock from "@/components/home/Dock";
import SearchPill from "@/components/home/SearchPill";
import type { TileHover } from "@/components/home/tiles/HomeTile";

interface HomeContentProps {
  scale: MotionValue<number>;
  items: HomeItem[];
  dockApps: string[];
  dockGap: number | null;
  pageCount: number;
  page: number;
  pagerX: MotionValue<string>;
  showDots: boolean;
  onSelectPage: (page: number) => void;
  editMode: boolean;
  jiggle: boolean;
  hiddenKey: string | null;
  hoverId: string | null;
  hover: TileHover;
  darkLabel: boolean;
  /** Large screen: the floating dock takes the dock's place and the search pill centers on the two visible pages. */
  unfolded: boolean;
  onRemoveTile: (kind: "app" | "folder", id: string, source: "grid" | "dock" | "folder") => void;
  onRemoveWidget: (id: string) => void;
}

/** Everything that recedes behind an open folder: pages, search pill and dock. */
export default function HomeContent(props: HomeContentProps) {
  const { hiddenKey, onRemoveTile } = props;
  // Remove badges and jiggle follow in a background render: a drag that enters edit mode starts without re-rendering them
  const editMode = useDeferredValue(props.editMode);
  const jiggle = useDeferredValue(props.jiggle);
  return (
    <motion.div className="absolute inset-0" style={{ scale: props.scale }}>
      <HomePager
        items={props.items}
        pageCount={props.pageCount}
        page={props.page}
        x={props.pagerX}
        editMode={editMode}
        jiggle={jiggle}
        hiddenKey={hiddenKey}
        hoverId={props.hoverId}
        hover={props.hover}
        darkLabel={props.darkLabel}
        onRemoveTile={onRemoveTile}
        onRemoveWidget={props.onRemoveWidget}
      />
      <div
        className="pointer-events-none absolute inset-x-0 flex justify-center [&>*]:pointer-events-auto"
        data-home-ignore=""
        style={{ top: `calc(var(--u) * ${SEARCH_TOP})`, right: props.unfolded && props.pageCount > 1 ? `calc(var(--u) * -390)` : undefined }}
      >
        <SearchPill page={props.page} pageCount={props.pageCount} showDots={props.showDots} onSelectPage={props.onSelectPage} />
      </div>
      {!props.unfolded && <Dock apps={props.dockApps} gapIndex={props.dockGap} hiddenKey={hiddenKey} editMode={editMode} jiggle={jiggle} onRemove={onRemoveTile} />}
    </motion.div>
  );
}
