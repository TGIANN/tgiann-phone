import { useCallback, useEffect, useState } from "react";
import { billingApi } from "@/components/apps/billing/billingApi";
import type { BillingNearbyPlayer } from "@/types/billing";

/** Players within reach, scanned whenever the Nearby source is shown and on refresh; null only while the first scan runs, later scans keep the last list until they answer. */
export function useNearby(active: boolean) {
  const [scanId, setScanId] = useState(0);
  const [result, setResult] = useState<{ scanId: number; players: BillingNearbyPlayer[] } | null>(null);
  const refresh = useCallback(() => setScanId((n) => n + 1), []);

  useEffect(() => {
    if (!active) return;
    let alive = true;
    billingApi
      .nearby()
      .then((res) => alive && setResult({ scanId, players: res?.ok && res.players ? res.players : [] }))
      .catch(() => alive && setResult({ scanId, players: [] }));
    return () => {
      alive = false;
    };
  }, [active, scanId]);

  return { players: result?.players ?? null, refresh };
}
