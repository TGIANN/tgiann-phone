import { useRef, type PointerEvent, type WheelEvent, type MouseEvent } from "react";
import { uPx } from "@/lib/phoneUnits";

const SWIPE_U = 40;
const WHEEL_PX = 60;
const WHEEL_COOLDOWN_MS = 380;

/** Horizontal swipe and wheel paging (months, weeks). A swipe swallows the click that follows it. */
export function useSwipePaging(onPage: (dir: 1 | -1) => void, wheelVertical = true) {
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const swallow = useRef(false);
  const wheel = useRef({ acc: 0, until: 0 });

  return {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (e.button !== 0) return;
      start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
      swallow.current = false;
    },
    onPointerUp: (e: PointerEvent<HTMLElement>) => {
      const s = start.current;
      start.current = null;
      if (!s || s.id !== e.pointerId) return;
      const dx = e.clientX - s.x;
      const dy = e.clientY - s.y;
      if (Math.abs(dx) < SWIPE_U * uPx() || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      swallow.current = true;
      onPage(dx < 0 ? 1 : -1);
    },
    onPointerCancel: () => {
      start.current = null;
    },
    onClickCapture: (e: MouseEvent<HTMLElement>) => {
      if (!swallow.current) return;
      swallow.current = false;
      e.stopPropagation();
      e.preventDefault();
    },
    onWheel: (e: WheelEvent<HTMLElement>) => {
      const now = performance.now();
      const w = wheel.current;
      if (now < w.until) return;
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : wheelVertical ? e.deltaY : 0;
      if (delta === 0) return;
      if (Math.sign(delta) !== Math.sign(w.acc)) w.acc = 0;
      w.acc += delta;
      if (Math.abs(w.acc) < WHEEL_PX) return;
      onPage(w.acc > 0 ? 1 : -1);
      w.acc = 0;
      w.until = now + WHEEL_COOLDOWN_MS;
    },
  };
}
