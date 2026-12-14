import { LOCK_CELL } from "@/lib/lockWidgets";
import { boxGlassPos, glassFill } from "@/lib/wallpaperGlass";
import { LOCK_WIDGET_VIEWS } from "@/components/lock/widgets/lockWidgetRegistry";
import type { LockScreenConfig } from "@/lib/lockScreen";
import { lockWidgetBoxes } from "@/components/lock/widgets/lockWidgetBoxes";

const TINT = "rgba(255,255,255,0.15)";
const SOLID = "rgba(255,255,255,0.18)";
const u = (n: number) => `calc(var(--u) * ${n})`;

/** Widget row under the clock, drawn in the clock's color: circles sit on a frosted disc (fake glass when the layers
 *  are ready), rectangles are bare text. */
export default function LockWidgetRow({ lock, glass }: { lock: LockScreenConfig; glass: string[] | null }) {
  return (
    <>
      {lockWidgetBoxes(lock).map(({ widget, left, top, width }) => {
        const View = LOCK_WIDGET_VIEWS[widget.id];
        return (
          <div
            key={`${widget.id}.${widget.size}`}
            className="pointer-events-none absolute overflow-hidden"
            style={{
              left: u(left),
              top: u(top),
              width: u(width),
              height: u(LOCK_CELL),
              borderRadius: widget.size === "circle" ? "9999px" : undefined,
              color: lock.clock.color,
              ...(widget.size === "circle" ? glassFill(glass, TINT, SOLID, boxGlassPos(left, top)) : {}),
            }}
          >
            <View size={widget.size} />
          </div>
        );
      })}
    </>
  );
}
