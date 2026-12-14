import { useEffect, useState } from "react";

/** Only answers slower than this dim the content; quick ones swap in place without a flash. */
export const DIM_DELAY = 300;

/** True once the fetch for `key` has been running longer than DIM_DELAY. */
export function useSlowFetch(fetching: boolean, key: string) {
  const [slowKey, setSlowKey] = useState<string | null>(null);
  if (!fetching && slowKey !== null) setSlowKey(null);
  useEffect(() => {
    if (!fetching) return;
    const id = window.setTimeout(() => setSlowKey(key), DIM_DELAY);
    return () => window.clearTimeout(id);
  }, [fetching, key]);
  return fetching && slowKey === key;
}
