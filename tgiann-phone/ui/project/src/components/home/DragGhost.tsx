import { motion, useTransform, type MotionValue } from "motion/react";
import { useAppSelector } from "@/app/hooks";
import { selectBadgeCounts, sumBadges } from "@/store/notifSelectors";
import AppBadge from "@/components/home/tiles/AppBadge";
import TodayEventsPip from "@/components/home/tiles/TodayEventsPip";
import { getWidgetMeta } from "@/lib/widgets";
import AppTileVisual from "@/components/home/tiles/AppTileVisual";
import FolderVisual from "@/components/home/tiles/FolderVisual";
import type { GhostVisual } from "@/components/home/dragTypes";

interface DragGhostProps {
  visual: GhostVisual | null;
  gx: MotionValue<number>;
  gy: MotionValue<number>;
  gs: MotionValue<number>;
}

const toU = (v: number) => `calc(var(--u) * ${v})`;
const SHADOW = "0 calc(var(--u) * 10) calc(var(--u) * 26) rgba(0,0,0,0.32)";

/** Lifted copy of the dragged tile, inside the home tree so it inherits --u. Labels stay hidden. */
export default function DragGhost({ visual, gx, gy, gs }: DragGhostProps) {
  const x = useTransform(gx, toU);
  const y = useTransform(gy, toU);
  const badges = useAppSelector(selectBadgeCounts);
  if (!visual) return null;
  const Widget = visual.kind === "widget" ? getWidgetMeta(visual.id)?.component : undefined;
  const badge = visual.kind === "folder" ? sumBadges(badges, visual.apps ?? []) : visual.kind === "app" ? (badges[visual.id] ?? 0) : 0;

  return (
    <motion.div
      className="pointer-events-none absolute top-0 left-0 z-40"
      style={{ x, y, scale: gs, width: toU(visual.w), height: toU(visual.h) }}
    >
      {visual.kind === "app" && <AppTileVisual appId={visual.id} className="size-full" />}
      {visual.kind === "folder" && <FolderVisual apps={visual.apps ?? []} />}
      {Widget && (
        <div className="size-full overflow-hidden rounded-[calc(var(--u)*22)]" style={{ boxShadow: SHADOW }}>
          <Widget size={visual.size ?? "small"} editing />
        </div>
      )}
      {visual.kind !== "widget" && <span className="absolute inset-0 rounded-[22.5%]" style={{ boxShadow: SHADOW }} />}
      {visual.kind !== "widget" && <AppBadge count={badge} size={visual.w} />}
      {visual.kind === "app" && visual.id === "calendar" && <TodayEventsPip size={visual.w} />}
    </motion.div>
  );
}
