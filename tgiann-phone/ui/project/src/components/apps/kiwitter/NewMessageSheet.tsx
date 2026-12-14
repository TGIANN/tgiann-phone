import { useEffect, useRef, useState } from "react";
import { UserRoundX } from "lucide-react";
import { useAppDispatch } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { useSheetFocus } from "@/hooks/useSheetFocus";
import { openDraft } from "@/store/chatSlice";
import { cacheProfiles } from "@/store/socialSlice";
import Sheet from "@/components/Sheet";
import VirtualList from "@/components/VirtualList";
import EmptyState from "@/components/social/EmptyState";
import ProfileRow from "@/components/social/ProfileRow";
import SearchPill from "@/components/social/SearchPill";
import { kiwitterApi } from "@/components/apps/kiwitter/kiwitterApi";
import { KIWITTER_APP } from "@/components/apps/kiwitter/kiwitterAdapter";
import { kiwitterAddress } from "@/components/apps/kiwitter/useKiwitterAddressNames";
import { useKiwitterState } from "@/components/apps/kiwitter/useKiwitterLoad";
import { useKiwitterFollows } from "@/components/apps/kiwitter/useKiwitterFollows";
import type { SocialProfileSummary } from "@/types/social";

const SHEET_H = 620;
const DEBOUNCE_MS = 250;

/** Pick who to write to: people the viewer follows, or anyone through the search. Picking opens a draft chat. */
export default function NewMessageSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const lang = useLang();
  const [session, setSession] = useState({ open, key: 0 });
  if (open !== session.open)
    setSession({ open, key: open ? session.key + 1 : session.key });
  return (
    <Sheet
      open={open}
      onClose={onClose}
      theme={KIWITTER_APP}
      height={SHEET_H}
      title={lang("UI_SOCIAL_NEW_MESSAGE")}
    >
      {session.key > 0 && (
        <NewMessageBody key={session.key} active={open} onClose={onClose} />
      )}
    </Sheet>
  );
}

function NewMessageBody({
  active,
  onClose,
}: {
  active: boolean;
  onClose: () => void;
}) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const ownId = useKiwitterState()?.profile?.id ?? 0;
  const following = useKiwitterFollows(ownId, "following");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{
    query: string;
    items: SocialProfileSummary[];
  } | null>(null);
  const inputRef = useSheetFocus<HTMLInputElement>(active);
  const requestId = useRef(0);
  const q = query.trim().replace(/^@/, "");

  useEffect(() => {
    if (!q) return;
    const id = ++requestId.current;
    const timer = window.setTimeout(() => {
      kiwitterApi
        .searchProfiles(q)
        .then((res) => {
          if (id === requestId.current)
            setResults({
              query: q,
              items: res?.ok
                ? (res.items ?? []).filter((p) => p.id !== ownId)
                : [],
            });
        })
        .catch(() => {});
    }, DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [q, ownId]);

  const items: SocialProfileSummary[] = q
    ? (results?.items ?? [])
    : following.items;
  const loading = q ? results?.query !== q : following.loading;

  const pick = (profile: SocialProfileSummary) => {
    dispatch(cacheProfiles({ app: KIWITTER_APP, items: [profile] }));
    dispatch(
      openDraft({ app: KIWITTER_APP, address: kiwitterAddress(profile.id) }),
    );
    onClose();
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="px-[calc(var(--u)*16)] pb-[calc(var(--u)*8)]">
        <SearchPill
          value={query}
          onChange={setQuery}
          placeholder={lang("UI_SOCIAL_SEARCH_PLACEHOLDER")}
          inputRef={inputRef}
          className="w-full"
        />
      </div>
      <div className="relative min-h-0 flex-1">
        <VirtualList<SocialProfileSummary>
          items={items}
          estimateSize={64}
          paddingEnd={24}
          getItemKey={(p) => p.id}
          loading={loading && items.length === 0}
          renderItem={(p) => <ProfileRow profile={p} onOpen={() => pick(p)} />}
          empty={
            !loading && (
              <EmptyState
                icon={UserRoundX}
                title={lang("UI_SOCIAL_SEARCH_EMPTY")}
                desc={q ? undefined : lang("UI_SOCIAL_SEARCH_HINT")}
                className="pt-[calc(var(--u)*40)]"
              />
            )
          }
          className="absolute inset-0"
        />
      </div>
    </div>
  );
}
