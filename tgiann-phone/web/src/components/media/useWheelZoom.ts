import { useCallback, useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import { useSpring, type SpringOptions } from "motion/react";

export const ZOOM_MIN = 1;
export const ZOOM_MAX = 5;
const WHEEL_STEP = 1.15;
const DOUBLE_CLICK_ZOOM = 2.5;

interface ZoomTarget {
  s: number;
  x: number;
  y: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Cursor position relative to the frame centre, in frame layout px. */
function pointIn(el: HTMLElement, clientX: number, clientY: number) {
  const rect = el.getBoundingClientRect();
  const ratioX = rect.width ? el.offsetWidth / rect.width : 1;
  const ratioY = rect.height ? el.offsetHeight / rect.height : 1;
  return {
    x: (clientX - rect.left) * ratioX - el.offsetWidth / 2,
    y: (clientY - rect.top) * ratioY - el.offsetHeight / 2,
  };
}

/**
 * Wheel / drag / double-click zoom for a clipping frame. The content wrapper is
 * transformed by `translate(x, y) scale(s)` around its centre, so a frame point p
 * (from centre) lands at s * p + t. Zooming keeps the point under the cursor fixed
 * and the translation is clamped to +-(s - 1) * size / 2 so the image always covers the frame.
 */
export function useWheelZoom(frameRef: RefObject<HTMLDivElement | null>, spring: SpringOptions, instant: boolean, onZoom?: (scale: number) => void) {
  const scale = useSpring(1, spring);
  const x = useSpring(0, spring);
  const y = useSpring(0, spring);
  const target = useRef<ZoomTarget>({ s: 1, x: 0, y: 0 });
  const drag = useRef<{ id: number; px: number; py: number; x: number; y: number } | null>(null);
  const onZoomRef = useRef(onZoom);
  const [zoom, setZoom] = useState(1);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    onZoomRef.current = onZoom;
  }, [onZoom]);

  const apply = useCallback(
    (next: ZoomTarget, jump: boolean) => {
      const el = frameRef.current;
      if (!el) return;
      const raw = clamp(next.s, ZOOM_MIN, ZOOM_MAX);
      const s = raw < 1.001 ? 1 : raw;
      const maxX = ((s - 1) * el.offsetWidth) / 2;
      const maxY = ((s - 1) * el.offsetHeight) / 2;
      const prev = target.current.s;
      target.current = { s, x: clamp(next.x, -maxX, maxX), y: clamp(next.y, -maxY, maxY) };
      const snap = jump || instant;
      for (const [mv, v] of [
        [scale, s],
        [x, target.current.x],
        [y, target.current.y],
      ] as const) {
        if (snap) mv.jump(v);
        else mv.set(v);
      }
      setZoom(s);
      if (s !== prev) onZoomRef.current?.(s);
    },
    [frameRef, instant, scale, x, y]
  );

  /** Zooms to `s` keeping the frame point (cx, cy) from the centre fixed. */
  const zoomTo = useCallback(
    (s: number, cx = 0, cy = 0) => {
      const cur = target.current;
      const ns = clamp(s, ZOOM_MIN, ZOOM_MAX);
      const r = ns / cur.s;
      apply({ s: ns, x: cx - r * (cx - cur.x), y: cy - r * (cy - cur.y) }, false);
    },
    [apply]
  );

  const step = useCallback((dir: 1 | -1) => zoomTo(target.current.s * WHEEL_STEP ** (dir * 3)), [zoomTo]);
  const reset = useCallback(() => zoomTo(1), [zoomTo]);

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaMode === 2 ? e.deltaY * 100 : e.deltaY;
      const notches = clamp(-dy / 100, -3, 3);
      if (!notches) return;
      const p = pointIn(el, e.clientX, e.clientY);
      zoomTo(target.current.s * WHEEL_STEP ** notches, p.x, p.y);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [frameRef, zoomTo]);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || target.current.s <= 1) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, px: e.clientX, py: e.clientY, x: target.current.x, y: target.current.y };
    setDragging(true);
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    apply({ s: target.current.s, x: d.x + e.clientX - d.px, y: d.y + e.clientY - d.py }, true);
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!drag.current || drag.current.id !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    drag.current = null;
    setDragging(false);
  };

  const onDoubleClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (target.current.s > 1.01) {
      reset();
      return;
    }
    const el = frameRef.current;
    if (!el) return;
    const p = pointIn(el, e.clientX, e.clientY);
    zoomTo(DOUBLE_CLICK_ZOOM, p.x, p.y);
  };

  return {
    scale,
    x,
    y,
    zoom,
    dragging,
    step,
    reset,
    handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp, onDoubleClick },
  };
}
