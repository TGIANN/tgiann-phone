import { useEffect, useState, type CSSProperties } from "react";
import { CalendarOff, CalendarX2, UserRound } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { useIsAppPreview } from "@/lib/appPreview";
import type { CalendarEvent } from "@/types/calendar";
import Tooltip from "@/components/Tooltip";
import { useCalendarBoot } from "@/components/apps/calendar/useCalendarData";
import ExtraScreen, { ExtraList } from "@/components/apps/calendar/extra/ExtraScreen";
import EventCard, { EVENT_CARD_H } from "@/components/apps/calendar/extra/EventCard";
import BrowseFilters from "@/components/apps/calendar/extra/BrowseFilters";
import { browseKey, loadList, setBrowse, useExtraStore } from "@/components/apps/calendar/extra/extraStore";
import { useExtraTheme } from "@/components/apps/calendar/extra/extraTheme";
import { Spinner, StateMessage } from "@/components/apps/calendar/extra/parts";
import type { BrowseRequest } from "@/components/apps/calendar/extra/statsTypes";

const MINE: BrowseRequest = { filter: "mine", types: [], query: "" };

type Item = { kind: "filters" } | { kind: "state" } | { kind: "event"; ev: CalendarEvent };

export default function CalendarBrowse() {
  const t = useExtraTheme();
  const lang = useLang();
  const dispatch = useAppDispatch();
  const preview = useIsAppPreview();
  const boot = useCalendarBoot();
  const events = useAppSelector((s) => s.calendar.events);
  const browse = useExtraStore((s) => s.browse);
  const [query, setQuery] = useState(browse.query);
  const request: BrowseRequest = { filter: browse.filter, types: browse.types, query: query.trim() };
  const key = browseKey(request);
  const list = useExtraStore((s) => s.lists[key]);
  const enabled = Boolean(boot?.eventsEnabled);

  useEffect(() => {
    const id = window.setTimeout(() => setQuery(browse.query), 250);
    return () => window.clearTimeout(id);
  }, [browse.query]);

  useEffect(() => {
    if (preview || !enabled) return;
    loadList(dispatch, key, [{ filter: browse.filter, types: browse.types, query: query.trim() }], browse.filter === "expired" ? "desc" : "asc");
  }, [preview, enabled, key, browse.filter, browse.types, query, dispatch]);

  useEffect(() => {
    if (preview || !enabled) return;
    loadList(dispatch, browseKey(MINE), [MINE]);
  }, [preview, enabled, dispatch]);

  const items = (list?.keys ?? []).map((k) => events[k]).filter((ev): ev is CalendarEvent => Boolean(ev));
  const mineCount = Object.values(events).filter((ev) => ev.source === "public" && ev.mine).length;
  const retry = () => loadList(dispatch, key, [request], browse.filter === "expired" ? "desc" : "asc");
  const state =
    list?.status === "loading" && items.length === 0 ? (
      <Spinner />
    ) : items.length > 0 ? null : list?.status === "error" ? (
      <StateMessage title={lang("UI_CAL_BROWSE_EMPTY_TITLE")} desc={lang(list.error ?? "UI_CAL_ERR_FAILED")} onRetry={retry} />
    ) : (
      <StateMessage icon={CalendarX2} title={lang("UI_CAL_BROWSE_EMPTY_TITLE")} desc={lang("UI_CAL_BROWSE_EMPTY_DESC")} />
    );
  const rows: Item[] = [{ kind: "filters" }, ...(state ? [{ kind: "state" } as const] : items.map((ev) => ({ kind: "event", ev }) as const))];

  const minePill = enabled && (
    <Tooltip label={lang("UI_CAL_BROWSE_MY_EVENTS", mineCount)} side="bottom">
      <button
        type="button"
        aria-label={lang("UI_CAL_BROWSE_MY_EVENTS", mineCount)}
        aria-pressed={browse.filter === "mine"}
        onClick={() => setBrowse({ filter: "mine" })}
        className="flex h-[calc(var(--u)*44)] cursor-pointer items-center gap-[calc(var(--u)*6)] rounded-full px-[calc(var(--u)*14)] text-[calc(var(--u)*14)] font-semibold tabular-nums transition-[opacity,transform,translate,scale,rotate] duration-150 hover:opacity-85 active:scale-96"
        style={{ background: browse.filter === "mine" ? t.accent : t.button, color: browse.filter === "mine" ? t.onAccent : t.buttonIcon, boxShadow: t.buttonShadow, "--pill-ring": t.accent } as CSSProperties}
      >
        <UserRound className="size-[calc(var(--u)*16)]" strokeWidth={2.2} />
        {mineCount}
      </button>
    </Tooltip>
  );

  return (
    <ExtraScreen title={lang("UI_CAL_BROWSE_TITLE")} right={minePill}>
      {!boot ? (
        <Spinner />
      ) : !enabled ? (
        <StateMessage icon={CalendarOff} title={lang("UI_CAL_PUBLIC_OFF_TITLE")} desc={lang("UI_CAL_PUBLIC_OFF_DESC")} />
      ) : (
        <ExtraList<Item>
          items={rows}
          getItemKey={(row) => (row.kind === "event" ? row.ev.key : row.kind)}
          estimateSize={EVENT_CARD_H}
          gap={12}
          renderItem={(row) => (row.kind === "filters" ? <BrowseFilters types={boot.eventTypes} /> : row.kind === "state" ? state : <EventCard ev={row.ev} />)}
        />
      )}
    </ExtraScreen>
  );
}
