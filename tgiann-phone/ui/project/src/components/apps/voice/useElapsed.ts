import { useEffect, useState } from "react";

const TICK_MS = 200;

/** Milliseconds since `since` (epoch ms), ticking while it is set; 0 when null. */
export function useElapsed(since: number | null): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (since === null) return;
    const id = window.setInterval(() => setNow(Date.now()), TICK_MS);
    return () => window.clearInterval(id);
  }, [since]);

  return since === null ? 0 : Math.max(0, now - since);
}
