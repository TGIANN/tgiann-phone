import { useEffect, useRef } from "react";
import { useAppSelector } from "@/app/hooks";

/** Calls `tick(now)` every animation frame while `active` and the phone is out; the caller writes to the DOM directly (no re-render per frame). */
export function useFrameTicker(active: boolean, tick: (now: number) => void) {
  const out = useAppSelector((s) => s.phone.open);
  const fn = useRef(tick);

  useEffect(() => {
    fn.current = tick;
  });

  useEffect(() => {
    fn.current(Date.now());
    if (!active || !out) return;
    let frame = 0;
    const loop = () => {
      fn.current(Date.now());
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [active, out]);
}
