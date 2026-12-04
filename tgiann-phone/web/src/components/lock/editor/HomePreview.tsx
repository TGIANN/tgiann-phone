import { useAppSelector } from "@/app/hooks";
import { homeWallpaperDef, type LockScreenConfig } from "@/lib/lockScreen";
import { GRID_CELLS, cellToXY, spanOf } from "@/lib/homeLayout";
import { COL_PITCH, DOCK, DOCK_PITCH, GRID_LEFT, GRID_TOP, ICON, ROW_PITCH, WIDGET_R } from "@/lib/homeGeometry";
import { selectLaunchableSet } from "@/store/appsSelectors";
import AppIcon from "@/components/appIcons/AppIcon";
import { WallpaperPaint } from "@/components/lock/editor/LockPreview";

const at = (left: number, top: number, w: number, h: number) => ({
  left: `calc(var(--u) * ${left})`,
  top: `calc(var(--u) * ${top})`,
  width: `calc(var(--u) * ${w})`,
  height: `calc(var(--u) * ${h})`,
});

/** The paired home screen at full size: its wallpaper (blurred or not) under the first page and the dock. */
export default function HomePreview({ lock, dock = true }: { lock: LockScreenConfig; dock?: boolean }) {
  const tgiAvatar = useAppSelector((s) => s.settings.tgiAvatar);
  const layout = useAppSelector((s) => s.settings.homeLayout);
  const dockApps = useAppSelector((s) => s.settings.dockApps);
  const launchable = useAppSelector(selectLaunchableSet);
  const page = layout.filter((item) => item.cell < GRID_CELLS && (item.type !== "app" || launchable.has(item.id)));

  return (
    <div className="relative h-[calc(var(--u)*844)] w-[calc(var(--u)*390)] overflow-hidden">
      <WallpaperPaint def={homeWallpaperDef(lock, tgiAvatar)} blur={lock.home.blur} />
      {page.map((item) => {
        const { x, y } = cellToXY(item.cell);
        const left = GRID_LEFT + x * COL_PITCH;
        const top = GRID_TOP + y * ROW_PITCH;
        if (item.type === "app")
          return (
            <span key={`a:${item.id}`} className="absolute" style={at(left, top, ICON, ICON)}>
              <AppIcon appId={item.id} className="size-full" />
            </span>
          );
        const span = spanOf(item);
        const w = (span.x - 1) * COL_PITCH + ICON;
        const h = (span.y - 1) * ROW_PITCH + ICON;
        return (
          <span
            key={`${item.type}:${item.id}`}
            className="absolute bg-[rgba(255,255,255,0.24)]"
            style={{ ...at(left, top, w, h), borderRadius: `calc(var(--u) * ${item.type === "widget" ? WIDGET_R : 13.5})` }}
          />
        );
      })}
      {dock && (
        <div className="absolute bg-[rgba(255,255,255,0.22)]" style={{ ...at(DOCK.x, DOCK.y, DOCK.w, DOCK.h), borderRadius: `calc(var(--u) * ${DOCK.r})` }}>
          {dockApps
            .filter((id) => launchable.has(id))
            .slice(0, 4)
            .map((id, i) => (
              <span key={id} className="absolute" style={at(DOCK.pad + i * DOCK_PITCH, (DOCK.h - ICON) / 2, ICON, ICON)}>
                <AppIcon appId={id} className="size-full" />
              </span>
            ))}
        </div>
      )}
    </div>
  );
}
