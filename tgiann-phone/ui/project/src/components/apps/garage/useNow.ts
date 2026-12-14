import { useEffect, useState } from "react";

/** Epoch ms that re-renders every `stepMs` until `until` (countdowns); stops ticking once it passes. */
export function useNow(until: number | null | undefined, stepMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!until) return;
    let id = 0;
    const tick = () => {
      const n = Date.now();
      setNow(n);
      if (n >= until) window.clearInterval(id);
    };
    const first = window.setTimeout(tick, 0);
    id = window.setInterval(tick, stepMs);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, [until, stepMs]);
  return now;
}
