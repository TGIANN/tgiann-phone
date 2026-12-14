import { memo } from "react";
import { motion } from "motion/react";
import { useAnim } from "@/lib/anim";
import AppTileVisual from "@/components/home/tiles/AppTileVisual";
import FolderVisual from "@/components/home/tiles/FolderVisual";
import RemoveBadge from "@/components/home/tiles/RemoveBadge";
import AppBadge from "@/components/home/tiles/AppBadge";
import TodayEventsPip from "@/components/home/tiles/TodayEventsPip";
import TileLabel from "@/components/home/tiles/TileLabel";
import Jiggle from "@/components/home/tiles/Jiggle";
import { useTilePosition } from "@/components/home/tiles/useTilePosition";
import { homeGlassPos } from "@/lib/wallpaperGlass";

/** Folder hover feedback while an app is dragged over this tile. */
export type TileHover = "none" | "create" | "add";

interface HomeTileProps {
  kind: "app" | "folder";
  id: string;
  /** Folder contents (folders only). */
  apps?: string[];
  label: string;
  /** Icon top-left inside the page, screen units. */
  x: number;
  y: number;
  /** Where the tile is hit-tested from: grid, dock or the open folder. */
  source: "grid" | "dock" | "folder";
  showLabel: boolean;
  editMode: boolean;
  jiggle: boolean;
  hidden: boolean;
  hover: TileHover;
  darkLabel: boolean;
  /** Notification count (folders: sum of their apps). */
  badge: number;
  removeLabel: string;
  onRemove?: (kind: "app" | "folder", id: string, source: "grid" | "dock" | "folder") => void;
}

/** App or folder icon. Position, hover scale and jiggle live on separate layers so they never fight. */
function HomeTile({ kind, id, apps, label, x, y, source, showLabel, editMode, jiggle, hidden, hover, darkLabel, badge, removeLabel, onRemove }: HomeTileProps) {
  const anim = useAnim();
  const pos = useTilePosition(x, y, anim.homeFx.reflow);
  const iconScale = hover === "create" ? 0.85 : hover === "add" ? 1.15 : 1;
  const glassPos = source === "grid" ? homeGlassPos(x, y) : undefined;

  return (
    <motion.div
      data-hit={source}
      data-id={id}
      className="group absolute top-0 left-0 size-[calc(var(--u)*60)]"
      style={{ x: pos.x, y: pos.y, visibility: hidden ? "hidden" : undefined }}
    >
      <Jiggle seed={id} on={jiggle} originX={30} originY={30}>
        <motion.span
          className="pointer-events-none absolute inset-0 rounded-[22.5%] bg-[rgba(255,255,255,0.32)] shadow-[inset_0_0_0_calc(var(--u)*0.5)_rgba(255,255,255,0.4)]"
          initial={false}
          animate={{ scale: hover === "create" ? 1.15 : 0.7, opacity: hover === "create" ? 1 : 0 }}
          transition={anim.homeFx.hover}
        />
        <motion.span className="absolute inset-0 block" initial={false} animate={{ scale: iconScale }} transition={anim.homeFx.hover}>
          {kind === "folder" ? <FolderVisual apps={apps ?? []} glassPos={glassPos} /> : <AppTileVisual appId={id} className="size-full" glassPos={glassPos} />}
          <span className="pointer-events-none absolute inset-0 rounded-[22.5%] bg-[rgba(255,255,255,0.1)] opacity-0 transition-opacity duration-150 group-hover:opacity-100" />
          <span className="pointer-events-none absolute inset-0 rounded-[22.5%] bg-[rgba(0,0,0,0.3)] opacity-0 transition-opacity duration-[80ms] group-data-[pressed]:opacity-100" />
        </motion.span>
        <AppBadge count={badge} />
        {kind === "app" && id === "calendar" && <TodayEventsPip />}
        {showLabel && <TileLabel text={label} dark={darkLabel} top={65} width={84} />}
        {editMode && onRemove && <RemoveBadge label={removeLabel} onRemove={() => onRemove(kind, id, source)} />}
      </Jiggle>
    </motion.div>
  );
}

export default memo(HomeTile);
