import { useEffect, useState } from "react";
import { useDebouncedValue } from "@tanstack/react-pacer/debouncer";
import type { SocialProfileSummary } from "@/types/social";
import { useSocial } from "@/components/social/SocialContext";

const MAX_ROWS = 4;

/** Profiles matching the "@query" being typed (200 ms debounce); empty query = no list. */
export function useMentionSearch(query: string | null) {
  const { api } = useSocial();
  const [debounced] = useDebouncedValue(query ?? "", { wait: 200 });
  const [result, setResult] = useState<{ query: string; items: SocialProfileSummary[] }>({ query: "", items: [] });

  useEffect(() => {
    if (!debounced) return;
    let alive = true;
    api
      .searchProfiles(debounced)
      .then((res) => {
        if (alive) setResult({ query: debounced, items: (res?.ok ? (res.items ?? []) : []).slice(0, MAX_ROWS) });
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [debounced, api]);

  return query && result.query === debounced && debounced ? result.items : [];
}
