import { useEffect, useRef, useState } from "react";
import { UserRoundX } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { useSlowFetch } from "@/hooks/useSlowFetch";
import VirtualList from "@/components/VirtualList";
import EmptyState from "@/components/social/EmptyState";
import ProfileRow from "@/components/social/ProfileRow";
import { kiwitterApi } from "@/components/apps/kiwitter/kiwitterApi";
import { kiwitterNav } from "@/components/apps/kiwitter/kiwitterNav";
import type { SocialProfileSummary } from "@/types/social";

const DEBOUNCE_MS = 250;

interface SearchPeopleProps {
  query: string;
  paddingStart: number;
  paddingEnd: number;
}

/** People results: debounced `kiwitterSearchProfiles`, results keep showing (dimmed when slow) while the next query runs. */
export default function SearchPeople({
  query: raw,
  paddingStart,
  paddingEnd,
}: SearchPeopleProps) {
  const lang = useLang();
  const query = raw.trim().replace(/^[@#]/, "");
  const [result, setResult] = useState<{
    query: string;
    items: SocialProfileSummary[];
  } | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const requestId = useRef(0);

  useEffect(() => {
    if (!query) return;
    const id = ++requestId.current;
    const timer = window.setTimeout(() => {
      setPending(query);
      kiwitterApi
        .searchProfiles(query)
        .then((res) => {
          if (id === requestId.current)
            setResult({ query, items: res?.ok ? (res.items ?? []) : [] });
        })
        .catch(() => {})
        .finally(() => {
          if (id === requestId.current) setPending(null);
        });
    }, DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [query]);

  const loading = query !== "" && (pending !== null || result?.query !== query);
  const dim = useSlowFetch(loading, query);
  const items = query && result ? result.items : [];

  return (
    <div
      className="absolute inset-0 transition-opacity duration-200"
      style={{ opacity: dim ? 0.5 : 1 }}
    >
      {!loading && items.length === 0 && (
        <div
          className="absolute inset-x-0 bottom-0"
          style={{ top: `calc(var(--u) * ${paddingStart})` }}
        >
          <EmptyState
            icon={UserRoundX}
            title={lang("UI_SOCIAL_SEARCH_EMPTY")}
          />
        </div>
      )}
      <VirtualList
        items={items}
        estimateSize={64}
        getItemKey={(p) => p.id}
        renderItem={(p) => (
          <ProfileRow
            profile={p}
            onOpen={() => kiwitterNav.push({ kind: "profile", ref: p.id })}
          />
        )}
        paddingStart={paddingStart}
        paddingEnd={paddingEnd}
        className="absolute inset-0"
      />
    </div>
  );
}
