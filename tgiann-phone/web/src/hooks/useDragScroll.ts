import { useRef, useState } from "react";

/**
 * Mouse drag-to-scroll for horizontal strips (scroll wheels/touch don't help
 * a mouse user pan an overflow-x container). Direction-aware: only a mostly
 * horizontal move grabs the strip, vertical gestures stay with the children.
 */
export function useDragScroll<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [dragging, setDragging] = useState(false);
  const start = useRef<{ x: number; y: number; scroll: number } | null>(null);
  const activeRef = useRef(false);
  const moved = useRef(false);

  const stop = () => {
    start.current = null;
    activeRef.current = false;
    setDragging(false);
  };

  const handlers = {
    onPointerDown: (e: React.PointerEvent) => {
      start.current = { x: e.clientX, y: e.clientY, scroll: ref.current?.scrollLeft ?? 0 };
      moved.current = false;
    },
    onPointerMove: (e: React.PointerEvent) => {
      const s = start.current;
      if (!s || !ref.current) return;
      const dx = e.clientX - s.x;
      const dy = e.clientY - s.y;
      if (!activeRef.current) {
        if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return;
        activeRef.current = true;
        moved.current = true;
        setDragging(true);
      }
      ref.current.scrollLeft = s.scroll - dx;
    },
    onPointerUp: stop,
    onPointerLeave: stop,
    // A pan must not click the card the pointer released over
    onClickCapture: (e: React.MouseEvent) => {
      if (!moved.current) return;
      moved.current = false;
      e.preventDefault();
      e.stopPropagation();
    },
  };

  return { ref, dragging, handlers };
}
