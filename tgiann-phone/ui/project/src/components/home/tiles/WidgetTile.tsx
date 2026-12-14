import { memo } from "react";
import { motion } from "motion/react";
import { useAnim } from "@/lib/anim";
import { getWidgetMeta, type WidgetSize } from "@/lib/widgets";
import { cn } from "@/lib/utils";
import RemoveBadge from "@/components/home/tiles/RemoveBadge";
import TileLabel from "@/components/home/tiles/TileLabel";
import Jiggle from "@/components/home/tiles/Jiggle";
import { useTilePosition } from "@/components/home/tiles/useTilePosition";
import { useAppSelector } from "@/app/hooks";

interface WidgetTileProps {
  id: string;
  size: WidgetSize;
  label: string;
  /** Widget rect inside the page, screen units. */
  x: number;
  y: number;
  w: number;
  h: number;
  editMode: boolean;
  jiggle: boolean;
  hidden: boolean;
  darkLabel: boolean;
  removeLabel: string;
  onRemove: (id: string) => void;
}

/** A widget in its exact grid rect; the widget paints its own background. */
function WidgetTile({ id, size, label, x, y, w, h, editMode, jiggle, hidden, darkLabel, removeLabel, onRemove }: WidgetTileProps) {
  const anim = useAnim();
  const pos = useTilePosition(x, y, anim.homeFx.reflow);
  const showLabel = useAppSelector((s) => s.settings.showAppLabels);
  const meta = getWidgetMeta(id);
  if (!meta) return null;
  const Widget = meta.component;

  return (
    <motion.div
      data-hit="grid"
      data-id={id}
      data-widget=""
      className="absolute top-0 left-0"
      style={{ x: pos.x, y: pos.y, width: `calc(var(--u) * ${w})`, height: `calc(var(--u) * ${h})`, visibility: hidden ? "hidden" : undefined }}
    >
      <Jiggle seed={`w:${id}`} on={jiggle} small originX={w / 2} originY={h / 2}>
        <div className={cn("absolute inset-0 overflow-hidden rounded-[calc(var(--u)*22)]", editMode && "pointer-events-none")}>
          <Widget size={size} editing={editMode} />
        </div>
        {showLabel && <TileLabel text={label} dark={darkLabel} top={h + 5} width={w} />}
        {editMode && <RemoveBadge label={removeLabel} onRemove={() => onRemove(id)} />}
      </Jiggle>
    </motion.div>
  );
}

export default memo(WidgetTile);
