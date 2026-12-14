import { useEffect, useMemo, useState } from "react";
import { fetchNui } from "@/lib/nui";
import type { TDropSend, TDropTarget } from "@/store/tdropSlice";
import { MOCK_TDROP_NEARBY } from "@/dev/mockNui";

const REFRESH_MS = 5000;

interface NearbyResult {
  ok?: boolean;
  targets?: TDropTarget[];
}

/**
 * Nearby scan (initial + refresh loop) merged with everyone already sent to,
 * so a recipient who walks out of range keeps their row and status.
 */
export function useTDropNearby(sends: TDropSend[]) {
  const [targets, setTargets] = useState<TDropTarget[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const scan = () => {
      fetchNui<NearbyResult>("tdropNearby", {}, { mockData: MOCK_TDROP_NEARBY, mockDelay: 600 })
        .then((res) => {
          if (cancelled) return;
          if (res?.ok) setTargets(res.targets ?? []);
          setLoaded(true);
        })
        .catch(() => {});
    };
    scan();
    const interval = window.setInterval(scan, REFRESH_MS);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, []);

  const rows = useMemo(() => {
    const seen = new Set(targets.map((target) => target.src));
    const gone = sends.filter((send) => !seen.has(send.src)).map((send) => ({ src: send.src, name: send.name }));
    return gone.length > 0 ? [...targets, ...gone] : targets;
  }, [targets, sends]);

  return { rows, loaded };
}
