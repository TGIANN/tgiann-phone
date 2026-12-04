import { startTransition, useEffect, useState } from "react";

/** Starts as `initial`; otherwise turns true in a transition once the page is idle, at least `delayMs` after the first frame. Hidden content gated on it mounts off the animation frames. */
export function useIdleReady(initial: boolean, delayMs = 0): boolean {
  const [ready, setReady] = useState(initial);

  useEffect(() => {
    if (ready) return;
    let timer = 0;
    let idle = 0;
    const raf = requestAnimationFrame(() => {
      timer = window.setTimeout(() => {
        idle = requestIdleCallback(() => startTransition(() => setReady(true)), { timeout: 1000 });
      }, delayMs);
    });
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      cancelIdleCallback(idle);
    };
  }, [ready, delayMs]);

  return ready;
}
