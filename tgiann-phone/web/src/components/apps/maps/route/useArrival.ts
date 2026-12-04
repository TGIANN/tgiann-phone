import { useCallback, useState } from "react";
import { useWhilePhoneOut } from "@/hooks/useClock";
import { formatClock } from "@/lib/format";

const TICK_MS = 15000;

/** Arrival clock ("16:42") for a route ETA in seconds; the base time refreshes every 15 s while the phone is out. */
export function useArrival(eta: number | undefined): string | null {
  const [now, setNow] = useState(() => Date.now());
  const tick = useCallback(() => setNow(Date.now()), []);
  useWhilePhoneOut(tick, TICK_MS);
  return eta === undefined ? null : formatClock(now + eta * 1000);
}
