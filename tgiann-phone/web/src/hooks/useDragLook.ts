import { useEffect, useRef, useState } from "react";

/** Deltas are scaled to this screen height so the Lua sensitivity is resolution independent. */
const REF_HEIGHT = 1080;
/** Share of the pending travel applied per 60 fps frame: light smoothing and a soft stop on release. */
const FOLLOW = 0.55;
const FRAME_MS = 1000 / 60;
/** Leftover travel (px) below this is flushed at once so the loop ends. */
const FLUSH = 0.05;

export type LookSink = (dx: number, dy: number) => void;

export interface DragLookOptions {
  /** Mouse buttons that start a drag (0 left, 2 right). */
  buttons?: readonly number[];
  /** Pointer-downs inside elements matching this selector stay plain clicks. */
  ignore?: string;
  /** Raw screen travel of every move while dragging. */
  onTravel?: (px: number) => void;
}

export interface DragLookHandlers {
  onPointerDown: (e: React.PointerEvent<Element>) => void;
  onPointerMove: (e: React.PointerEvent<Element>) => void;
  onPointerUp: (e: React.PointerEvent<Element>) => void;
  onPointerCancel: (e: React.PointerEvent<Element>) => void;
  onLostPointerCapture: (e: React.PointerEvent<Element>) => void;
}

const round = (v: number) => Math.round(v * 100) / 100;

/**
 * Drag-to-look input: captures the pointer while a button is held, accumulates the travel
 * and hands it to `send` at most once per animation frame. Nothing runs while idle.
 */
export function useDragLook(send: LookSink, options: DragLookOptions = {}): DragLookHandlers {
  const sendRef = useRef(send);
  const optionsRef = useRef(options);
  useEffect(() => {
    sendRef.current = send;
    optionsRef.current = options;
  });

  const [look] = useState(() => {
    const s = { id: null as number | null, x: 0, y: 0, pendingX: 0, pendingY: 0, raf: 0, last: 0 };

    const tick = (now: number) => {
      const dt = s.last ? Math.min(100, now - s.last) : FRAME_MS;
      s.last = now;
      const k = 1 - Math.pow(1 - FOLLOW, dt / FRAME_MS);
      let dx = s.pendingX * k;
      let dy = s.pendingY * k;
      if (Math.abs(s.pendingX - dx) < FLUSH && Math.abs(s.pendingY - dy) < FLUSH) {
        dx = s.pendingX;
        dy = s.pendingY;
      }
      s.pendingX -= dx;
      s.pendingY -= dy;
      if (dx !== 0 || dy !== 0) sendRef.current(round(dx), round(dy));
      if (s.pendingX !== 0 || s.pendingY !== 0) {
        s.raf = requestAnimationFrame(tick);
      } else {
        s.raf = 0;
        s.last = 0;
      }
    };

    const end = (e: React.PointerEvent<Element>) => {
      if (e.pointerId === s.id) s.id = null;
    };

    const handlers: DragLookHandlers = {
      onPointerDown: (e) => {
        const opts = optionsRef.current;
        if (s.id !== null || !(opts.buttons ?? [0]).includes(e.button)) return;
        if (opts.ignore && (e.target as Element).closest(opts.ignore)) return;
        s.id = e.pointerId;
        s.x = e.clientX;
        s.y = e.clientY;
        e.currentTarget.setPointerCapture(e.pointerId);
      },
      onPointerMove: (e) => {
        if (e.pointerId !== s.id) return;
        const dx = e.clientX - s.x;
        const dy = e.clientY - s.y;
        if (dx === 0 && dy === 0) return;
        s.x = e.clientX;
        s.y = e.clientY;
        const scale = REF_HEIGHT / window.innerHeight;
        s.pendingX += dx * scale;
        s.pendingY += dy * scale;
        optionsRef.current.onTravel?.(Math.abs(dx) + Math.abs(dy));
        if (!s.raf) s.raf = requestAnimationFrame(tick);
      },
      onPointerUp: end,
      onPointerCancel: end,
      onLostPointerCapture: end,
    };

    const stop = () => {
      cancelAnimationFrame(s.raf);
      s.raf = 0;
      s.last = 0;
      s.pendingX = 0;
      s.pendingY = 0;
      s.id = null;
    };

    return { handlers, stop };
  });

  useEffect(() => look.stop, [look]);

  return look.handlers;
}
