import { useEffect, useLayoutEffect, useRef, type KeyboardEvent, type RefObject } from "react";

/** Wheel delta (px) one notch or trackpad swipe must build up before it turns the page. */
const WHEEL_THRESHOLD = 24;
/** A pause this long ends a wheel gesture; a gesture turns at most one page per repeat window. */
const WHEEL_IDLE_MS = 180;
const WHEEL_REPEAT_MS = 450;

/**
 * Wheel and arrow keys for a snap carousel. Horizontal wheel always pages; vertical wheel pages only when the
 * gesture started over the carousel and a page is left in that direction, otherwise it scrolls the page.
 */
export function useCarouselInput<T extends HTMLElement>(viewport: RefObject<T | null>, index: number, count: number, go: (next: number) => void) {
  const latest = useRef({ index, count, go });
  useLayoutEffect(() => {
    latest.current = { index, count, go };
  });

  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    let acc = 0;
    let lastWheel = 0;
    let lastTurn = 0;
    let ownedByPage = false;

    const onAnyWheel = (e: WheelEvent) => {
      const now = performance.now();
      if (now - lastWheel > WHEEL_IDLE_MS) {
        ownedByPage = !(e.target instanceof Node && el.contains(e.target));
        acc = 0;
        lastTurn = 0;
      }
      lastWheel = now;
    };

    const onWheel = (e: WheelEvent) => {
      const horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      const delta = horizontal ? e.deltaX : e.deltaY;
      if (!delta) return;
      const { index: current, count: total, go: turn } = latest.current;
      const target = current + Math.sign(delta);
      const inRange = target >= 0 && target < total;
      if (!horizontal && (ownedByPage || !inRange)) return;
      e.preventDefault();
      if (Math.sign(acc) !== Math.sign(delta)) acc = 0;
      acc += delta;
      const now = performance.now();
      if (Math.abs(acc) < WHEEL_THRESHOLD || now - lastTurn < WHEEL_REPEAT_MS) return;
      acc = 0;
      lastTurn = now;
      if (inRange) turn(target);
    };

    document.addEventListener("wheel", onAnyWheel, { capture: true, passive: true });
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      document.removeEventListener("wheel", onAnyWheel, { capture: true });
      el.removeEventListener("wheel", onWheel);
    };
  }, [viewport]);

  return (e: KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    go(index + (e.key === "ArrowRight" ? 1 : -1));
  };
}
