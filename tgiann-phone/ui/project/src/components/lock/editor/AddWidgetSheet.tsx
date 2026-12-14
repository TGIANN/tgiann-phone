import { useLang } from "@/hooks/useLang";
import Sheet from "@/components/Sheet";
import Tooltip from "@/components/Tooltip";
import { useGalleryTheme } from "@/components/home/widgetGallery/galleryTheme";
import { LOCK_WIDGET_VIEWS } from "@/components/lock/widgets/lockWidgetRegistry";
import { LOCK_CELL, LOCK_ROW_UNITS, LOCK_WIDGETS, SIZE_UNITS, usedUnits, widgetWidth, type LockWidgetSize, type PlacedWidget } from "@/lib/lockWidgets";

const SCALE = 0.6;
const PREVIEW_BG = "#3d424b";
const u = (n: number) => `calc(var(--u) * ${n})`;

/** Add Widgets: every lock widget in each size it comes in, live; a size that no longer fits the row is dimmed. */
export default function AddWidgetSheet({ open, placed, onAdd, onClose }: { open: boolean; placed: PlacedWidget[]; onAdd: (widget: PlacedWidget) => void; onClose: () => void }) {
  const lang = useLang();
  const theme = useGalleryTheme();
  const free = LOCK_ROW_UNITS - usedUnits(placed);

  return (
    <Sheet open={open} onClose={onClose} height={462} background={theme.sheet} scrim={0} zClass="z-40">
      <div className="flex h-[calc(var(--u)*58)] items-center justify-between px-[calc(var(--u)*20)]">
        <span className="text-[calc(var(--u)*20)] leading-[calc(var(--u)*24)] font-bold" style={{ color: theme.text }}>
          {lang("UI_LOCKEDIT_ADD_WIDGETS")}
        </span>
        <button
          type="button"
          onClick={onClose}
          className="flex h-[calc(var(--u)*32)] cursor-pointer items-center rounded-full px-[calc(var(--u)*14)] text-[calc(var(--u)*15)] font-semibold outline-none transition-opacity duration-150 hover:opacity-80 active:opacity-60"
          style={{ background: theme.segmented.track, color: theme.accent }}
        >
          {lang("UI_LOCKEDIT_DONE")}
        </button>
      </div>
      <div className="grid grid-cols-2 gap-[calc(var(--u)*8)] px-[calc(var(--u)*16)]">
        {Object.entries(LOCK_WIDGETS).map(([id, def]) => {
          const View = LOCK_WIDGET_VIEWS[id];
          return (
            <div key={id} className="flex h-[calc(var(--u)*84)] flex-col justify-between rounded-[calc(var(--u)*18)] p-[calc(var(--u)*10)]" style={{ background: theme.card }}>
              <span className="truncate text-[calc(var(--u)*13)] leading-none font-semibold" style={{ color: theme.text }}>
                {lang(def.label)}
              </span>
              <div className="flex items-end gap-[calc(var(--u)*8)]">
                {def.sizes.map((size: LockWidgetSize) => {
                  const fits = SIZE_UNITS[size] <= free;
                  const w = widgetWidth(size);
                  const label = fits ? lang(def.label) : lang("UI_LOCKEDIT_NO_ROOM");
                  return (
                    <Tooltip key={size} label={label}>
                      <button
                        type="button"
                        aria-label={label}
                        disabled={!fits}
                        onClick={() => onAdd({ id, size })}
                        className="relative cursor-pointer overflow-hidden transition duration-150 hover:brightness-125 active:scale-94 disabled:cursor-default disabled:opacity-35"
                        style={{ width: u(w * SCALE), height: u(LOCK_CELL * SCALE), borderRadius: size === "circle" ? "9999px" : u(20 * SCALE), background: PREVIEW_BG }}
                      >
                        <span className="pointer-events-none absolute top-0 left-0 origin-top-left text-white" style={{ width: u(w), height: u(LOCK_CELL), transform: `scale(${SCALE})` }}>
                          <View size={size} />
                        </span>
                      </button>
                    </Tooltip>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </Sheet>
  );
}
