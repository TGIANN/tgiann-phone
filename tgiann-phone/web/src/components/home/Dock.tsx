import { useAppSelector } from "@/app/hooks";
import { selectBadgeCounts } from "@/store/notifSelectors";
import { getAppMeta } from "@/lib/apps";
import { DOCK, dockSlotRect } from "@/lib/homeGeometry";
import { useWallpaperGlass } from "@/hooks/useWallpaperGlass";
import { useLang } from "@/hooks/useLang";
import { glassFill, homeGlassPos } from "@/lib/wallpaperGlass";
import HomeTile from "@/components/home/tiles/HomeTile";

interface DockProps {
  apps: string[];
  /** Open slot while a dragged app hovers the dock. */
  gapIndex: number | null;
  hiddenKey: string | null;
  editMode: boolean;
  jiggle: boolean;
  onRemove: (kind: "app" | "folder", id: string, source: "grid" | "dock" | "folder") => void;
}

const RIM =
  "inset 0 0 0 calc(var(--u)*0.5) rgba(255,255,255,0.28), inset 0 calc(var(--u)*1) 0 rgba(255,255,255,0.35), 0 calc(var(--u)*6) calc(var(--u)*20) rgba(0,0,0,0.12)";

/** Glass dock: up to four label-less icons, evenly spaced; a hovering app opens a gap. */
export default function Dock({ apps, gapIndex, hiddenKey, editMode, jiggle, onRemove }: DockProps) {
  const glass = useWallpaperGlass();
  const t = useLang();
  const light = useAppSelector((s) => s.phone.wallpaperTone.body) === "dark";
  const count = apps.length + (gapIndex === null ? 0 : 1);
  const fill = glassFill(glass, light ? "rgba(255,255,255,0.35)" : "rgba(255,255,255,0.14)", light ? "rgba(255,255,255,0.55)" : "rgba(60,62,70,0.62)", homeGlassPos(DOCK.x, DOCK.y));
  const removeLabel = t("UI_HOME_REMOVE");
  const badges = useAppSelector(selectBadgeCounts);

  return (
    <>
      <div
        className="pointer-events-none absolute"
        style={{
          left: `calc(var(--u) * ${DOCK.x})`,
          top: `calc(var(--u) * ${DOCK.y})`,
          width: `calc(var(--u) * ${DOCK.w})`,
          height: `calc(var(--u) * ${DOCK.h})`,
          borderRadius: `calc(var(--u) * ${DOCK.r})`,
          ...fill,
          boxShadow: RIM,
        }}
      />
      {apps.map((id, i) => {
        const slot = gapIndex !== null && i >= gapIndex ? i + 1 : i;
        const r = dockSlotRect(slot, count);
        return (
          <HomeTile
            key={id}
            kind="app"
            id={id}
            label={getAppMeta(id).label}
            x={r.x}
            y={r.y}
            source="dock"
            showLabel={false}
            editMode={editMode}
            jiggle={jiggle}
            hidden={hiddenKey === `app:${id}`}
            hover="none"
            darkLabel={false}
            badge={badges[id] ?? 0}
            removeLabel={removeLabel}
            onRemove={onRemove}
          />
        );
      })}
    </>
  );
}
