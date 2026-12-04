import { Navigation, UserRoundSearch, UsersRound } from "lucide-react";
import type { ShareRequest } from "@/types/maps";
import { useLang } from "@/hooks/useLang";
import VirtualList from "@/components/VirtualList";
import EmptyState from "@/components/common/EmptyState";
import type { PersonEntry } from "@/components/apps/maps/find/useFindPeople";
import { useFindTheme } from "@/components/apps/maps/find/findTheme";
import { PillButton } from "@/components/apps/maps/find/buttons";
import PersonRow, { PERSON_ROW_H } from "@/components/apps/maps/find/people/PersonRow";
import RequestRow from "@/components/apps/maps/find/people/RequestRow";

type Item = { kind: "caption"; key: string; label: string } | { kind: "request"; request: ShareRequest } | { kind: "person"; entry: PersonEntry };

interface PeopleListProps {
  entries: PersonEntry[];
  requests: ShareRequest[];
  loaded: boolean;
  now: number;
  highlightRequest: number | null;
  onOpen: (number: string) => void;
  onAccept: (request: ShareRequest) => void;
  onDecline: (request: ShareRequest) => void;
  onShare: () => void;
  onRequest: () => void;
}

const itemKey = (item: Item) => (item.kind === "caption" ? `c:${item.key}` : item.kind === "request" ? `r:${item.request.id}` : `p:${item.entry.number}`);

/** Requests on top, then everyone in a share with the viewer; Share / Request pinned under the list. */
export default function PeopleList({ entries, requests, loaded, now, highlightRequest, onOpen, onAccept, onDecline, onShare, onRequest }: PeopleListProps) {
  const t = useFindTheme();
  const lang = useLang();

  const items: Item[] = [];
  if (requests.length > 0) {
    items.push({ kind: "caption", key: "requests", label: lang("UI_MAPS_REQUESTS") });
    for (const request of requests) items.push({ kind: "request", request });
    if (entries.length > 0) items.push({ kind: "caption", key: "people", label: lang("UI_MAPS_PEOPLE") });
  }
  for (const entry of entries) items.push({ kind: "person", entry });

  return (
    <div className="absolute inset-0 flex flex-col">
      <VirtualList
        items={items}
        estimateSize={PERSON_ROW_H}
        paddingEnd={8}
        getItemKey={itemKey}
        loading={!loaded}
        renderItem={(item) =>
          item.kind === "caption" ? (
            <p className="px-[calc(var(--u)*6)] pt-[calc(var(--u)*8)] pb-[calc(var(--u)*6)] text-[calc(var(--u)*13)] font-semibold" style={{ color: t.muted }}>
              {item.label}
            </p>
          ) : item.kind === "request" ? (
            <div className="pb-[calc(var(--u)*8)]">
              <RequestRow request={item.request} now={now} highlight={highlightRequest === item.request.id} onAccept={onAccept} onDecline={onDecline} />
            </div>
          ) : (
            <PersonRow entry={item.entry} now={now} onOpen={onOpen} />
          )
        }
        empty={<EmptyState icon={UsersRound} theme={t.empty} size="md" title={lang("UI_MAPS_PEOPLE_EMPTY")} desc={lang("UI_MAPS_PEOPLE_EMPTY_DESC")} className="pt-[calc(var(--u)*34)]" />}
        className="min-h-0 flex-1 px-[calc(var(--u)*6)]"
      />
      <div className="flex shrink-0 gap-[calc(var(--u)*8)] px-[calc(var(--u)*14)] pt-[calc(var(--u)*8)] pb-[calc(var(--u)*14)]" style={{ borderTop: `1px solid ${t.divider}` }}>
        <PillButton icon={Navigation} onClick={onShare}>
          {lang("UI_MAPS_SHARE_MY_LOCATION")}
        </PillButton>
        <PillButton icon={UserRoundSearch} variant="secondary" onClick={onRequest} className="w-auto shrink-0 px-[calc(var(--u)*18)]">
          {lang("UI_MAPS_REQUEST")}
        </PillButton>
      </div>
    </div>
  );
}
