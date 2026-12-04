import { useMemo } from "react";
import { motion, type MotionValue } from "motion/react";
import { pageOfCell, type HomeItem } from "@/lib/homeLayout";
import GridPage from "@/components/home/GridPage";
import type { TileHover } from "@/components/home/tiles/HomeTile";

interface HomePagerProps {
  items: HomeItem[];
  pageCount: number;
  page: number;
  x: MotionValue<string>;
  editMode: boolean;
  /** Jiggle allowed at all (edit mode and motion not off). */
  jiggle: boolean;
  hiddenKey: string | null;
  hoverId: string | null;
  hover: TileHover;
  darkLabel: boolean;
  onRemoveTile: (kind: "app" | "folder", id: string, source: "grid" | "dock" | "folder") => void;
  onRemoveWidget: (id: string) => void;
}

/** Horizontal track of full-width pages, moved as a whole by the pager motion value. */
export default function HomePager({ items, pageCount, page, x, editMode, jiggle, hiddenKey, hoverId, hover, darkLabel, onRemoveTile, onRemoveWidget }: HomePagerProps) {
  const byPage = useMemo(() => {
    const pages: HomeItem[][] = Array.from({ length: pageCount }, () => []);
    for (const item of items) pages[pageOfCell(item.cell)]?.push(item);
    return pages;
  }, [items, pageCount]);

  return (
    <motion.div className="absolute inset-0" style={{ x }}>
      {byPage.map((pageItems, p) => (
        <GridPage
          key={p}
          page={p}
          items={pageItems}
          editMode={editMode}
          jiggle={jiggle && Math.abs(p - page) <= 1}
          hiddenKey={hiddenKey}
          hoverId={hoverId}
          hover={hover}
          darkLabel={darkLabel}
          onRemoveTile={onRemoveTile}
          onRemoveWidget={onRemoveWidget}
        />
      ))}
    </motion.div>
  );
}
