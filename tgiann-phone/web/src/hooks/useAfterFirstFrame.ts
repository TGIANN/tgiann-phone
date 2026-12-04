import { startTransition, useEffect, useState } from "react";

/** False while mounting, true once the first frame is on screen (set in a transition). Secondary content gated on it stays out of the mount task. */
export function useAfterFirstFrame(): boolean {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => startTransition(() => setReady(true)));
    return () => cancelAnimationFrame(id);
  }, []);

  return ready;
}
