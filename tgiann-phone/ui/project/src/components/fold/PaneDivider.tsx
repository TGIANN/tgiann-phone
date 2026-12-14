import { useRef, useState } from "react";
import { faArrowsRotate, faRightLeft } from "@fortawesome/free-solid-svg-icons";
import { useAppDispatch } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { u } from "@/components/pulseGeometry";
import { unitPx } from "@/components/glass/glassConfig";
import { closePane, maximizePane, setSplitAxis, setSplitRatio, swapSplit } from "@/store/phoneSlice";
import { PANE_GAP, SPLIT_RATIO_MAX, SPLIT_RATIO_MIN, WORK_AREA, splitRects, type SplitLayout } from "@/lib/windows";
import WindowMenu, { type WindowMenuItem } from "@/components/fold/WindowMenu";

const HIT = 22;
const TAP_PX = 4;
/** Let go this close to an edge: the window on that side closes. */
const CLOSE_RATIO = 0.18;

const clampRatio = (value: number) => Math.min(SPLIT_RATIO_MAX, Math.max(SPLIT_RATIO_MIN, value));

/** Bar between two windows. Tap: swap and rotate. Drag: resize, up to an edge closes that window. Only the bar moves while dragged (a transform); the windows take the new size on release. */
export default function PaneDivider({ split }: { split: SplitLayout }) {
  const dispatch = useAppDispatch();
  const t = useLang();
  const { axis, ratio, first: firstApp, second: secondApp } = split;
  const barRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ from: number; next: number; length: number; moved: boolean } | null>(null);
  const [menu, setMenu] = useState(false);
  const row = axis === "row";
  const [first] = splitRects(axis, ratio);
  const at = (row ? first.w : first.h) + PANE_GAP / 2;

  const point = (e: React.PointerEvent) => (row ? e.clientX : e.clientY);

  const release = (next: number) => {
    if (next <= CLOSE_RATIO) dispatch(closePane(firstApp));
    else if (next < 1 - CLOSE_RATIO) dispatch(setSplitRatio(clampRatio(next)));
    else if (secondApp) dispatch(closePane(secondApp));
    else dispatch(maximizePane(firstApp));
  };

  const items: WindowMenuItem[] = [
    { icon: faArrowsRotate, label: t("UI_WINDOW_ROTATE"), run: () => dispatch(setSplitAxis(row ? "column" : "row")) },
    ...(secondApp ? [{ icon: faRightLeft, label: t("UI_WINDOW_SWAP"), run: () => dispatch(swapSplit()) }] : []),
  ];

  return (
    <>
      <div
        className="absolute z-[12] flex touch-none select-none items-center justify-center"
        style={{
          left: row ? u(at - HIT / 2) : 0,
          top: row ? 0 : u(at - HIT / 2),
          width: row ? u(HIT) : u(WORK_AREA.w),
          height: row ? u(WORK_AREA.h) : u(HIT),
          cursor: row ? "col-resize" : "row-resize",
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { from: point(e), next: ratio, length: (row ? WORK_AREA.w : WORK_AREA.h) * unitPx(), moved: false };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || !barRef.current) return;
          const delta = point(e) - d.from;
          if (Math.abs(delta) >= TAP_PX) d.moved = true;
          d.next = Math.min(1, Math.max(0, ratio + delta / d.length));
          const shift = (d.next - ratio) * d.length;
          barRef.current.style.transform = row ? `translateX(${shift}px)` : `translateY(${shift}px)`;
        }}
        onPointerUp={() => {
          const d = drag.current;
          drag.current = null;
          if (barRef.current) barRef.current.style.transform = "none";
          if (!d) return;
          if (!d.moved) setMenu(true);
          else release(d.next);
        }}
      >
        <div ref={barRef} className="flex items-center justify-center" style={{ width: row ? u(PANE_GAP) : "100%", height: row ? "100%" : u(PANE_GAP), background: "#000" }}>
          <span className="rounded-full bg-white" style={{ width: row ? u(5) : u(64), height: row ? u(64) : u(5) }} />
        </div>
      </div>
      {menu && <WindowMenu items={items} x={row ? at : WORK_AREA.w / 2} y={row ? WORK_AREA.h / 2 - 44 : at + 14} onClose={() => setMenu(false)} />}
    </>
  );
}
