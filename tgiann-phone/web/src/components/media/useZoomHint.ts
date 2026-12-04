import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

const REST_MS = 900;
const SHOW_MS = 3000;
const MOVE_TOLERANCE = 4;

let zoomedThisSession = false;
let shownThisOpen = false;

/** Called when the viewer opens: the hint may show once per open. */
export function resetZoomHintForViewer() {
  shownThisOpen = false;
}

/** Once the player has zoomed, the hint never comes back this session. */
export function markZoomUsed() {
  zoomedThisSession = true;
}

/** Shows the "scroll to zoom" hint after the cursor rests on an unzoomed image. */
export function useZoomHint() {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const anchor = useRef<{ x: number; y: number } | null>(null);
  const restTimer = useRef<number | undefined>(undefined);
  const hideTimer = useRef<number | undefined>(undefined);

  const clearTimers = () => {
    window.clearTimeout(restTimer.current);
    window.clearTimeout(hideTimer.current);
  };

  const hide = useCallback(() => {
    clearTimers();
    anchor.current = null;
    setPos(null);
  }, []);

  useEffect(() => clearTimers, []);

  const onPointerMove = (e: ReactPointerEvent, zoomed: boolean) => {
    if (zoomed || zoomedThisSession || shownThisOpen || e.buttons !== 0) return;
    const a = anchor.current;
    if (a && Math.hypot(e.clientX - a.x, e.clientY - a.y) <= MOVE_TOLERANCE) return;
    anchor.current = { x: e.clientX, y: e.clientY };
    window.clearTimeout(restTimer.current);
    restTimer.current = window.setTimeout(() => {
      if (zoomedThisSession || shownThisOpen || !anchor.current) return;
      shownThisOpen = true;
      setPos(anchor.current);
      hideTimer.current = window.setTimeout(hide, SHOW_MS);
    }, REST_MS);
  };

  return { pos, onPointerMove, hide };
}
