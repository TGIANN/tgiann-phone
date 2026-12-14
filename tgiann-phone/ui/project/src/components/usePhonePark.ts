import { startTransition, useState } from "react";
import { useIdleReady } from "@/hooks/useIdleReady";
import { anyFrameKeepAlive } from "@/components/customApp/frameKeepAlive";

/**
 * The phone stays mounted while put away. Once the slide-out ends it parks
 * (hidden) and its screen is rebuilt in the background under a new `session`
 * key, so every pick-up starts from a fresh, already rendered tree. The first
 * tree is built when the page goes idle after load.
 */
export function usePhonePark(open: boolean) {
  const [parked, setParked] = useState(!open);
  const [session, setSession] = useState(0);
  const primed = useIdleReady(open);
  if (open && parked) setParked(false);

  const onClosed = () => {
    if (parked) return;
    setParked(true);
    // An app page running a live stream would die with the rebuilt screen: keep this tree until the stream ends
    if (anyFrameKeepAlive()) return;
    startTransition(() => setSession((s) => s + 1));
  };

  return { parked, session, screenMounted: primed || !parked, onClosed };
}
