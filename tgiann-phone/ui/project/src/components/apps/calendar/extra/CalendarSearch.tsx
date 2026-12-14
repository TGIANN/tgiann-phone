import { useEffect } from "react";
import { Search, SearchX } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { useIsAppPreview } from "@/lib/appPreview";
import { setCalendarQuery } from "@/store/calendarSlice";
import type { CalendarEvent } from "@/types/calendar";
import SearchField from "@/components/common/SearchField";
import { useCalendarBoot } from "@/components/apps/calendar/useCalendarData";
import { formatDayTitle, formatWeekdayShort, startOfDay } from "@/components/apps/calendar/calendarFormat";
import ExtraScreen, { ExtraList } from "@/components/apps/calendar/extra/ExtraScreen";
import EventRow, { EVENT_ROW_H } from "@/components/apps/calendar/extra/EventRow";
import { loadList, useExtraStore } from "@/components/apps/calendar/extra/extraStore";
import { useExtraTheme } from "@/components/apps/calendar/extra/extraTheme";
import { Spinner, StateMessage } from "@/components/apps/calendar/extra/parts";

type Item = { kind: "day"; day: number } | { kind: "event"; ev: CalendarEvent };

const MIN_PUBLIC_QUERY = 2;

const matches = (ev: CalendarEvent, q: string) => [ev.title, ev.location, ev.description].some((text) => (text ?? "").toLowerCase().includes(q));

function groupByDay(events: CalendarEvent[]): Item[] {
  const items: Item[] = [];
  let day = -1;
  for (const ev of events) {
    const d = startOfDay(ev.start);
    if (d !== day) {
      day = d;
      items.push({ kind: "day", day: d });
    }
    items.push({ kind: "event", ev });
  }
  return items;
}

export default function CalendarSearch() {
  const t = useExtraTheme();
  const lang = useLang();
  const dispatch = useAppDispatch();
  const preview = useIsAppPreview();
  const boot = useCalendarBoot();
  const query = useAppSelector((s) => s.calendar.query);
  const events = useAppSelector((s) => s.calendar.events);
  const remote = useExtraStore((s) => s.lists.search);
  const q = query.trim().toLowerCase();
  const publicSearch = Boolean(boot?.eventsEnabled) && q.length >= MIN_PUBLIC_QUERY;
  const fetchPublic = () => loadList(dispatch, "search", [{ filter: "upcoming", types: [], query: q }]);

  useEffect(() => {
    if (preview || !publicSearch) return;
    const id = window.setTimeout(() => loadList(dispatch, "search", [{ filter: "upcoming", types: [], query: q }]), 250);
    return () => window.clearTimeout(id);
  }, [preview, publicSearch, q, dispatch]);

  const found = new Map<string, CalendarEvent>();
  if (q) for (const ev of Object.values(events)) if (matches(ev, q)) found.set(ev.key, ev);
  const items = groupByDay([...found.values()].sort((a, b) => a.start - b.start || a.title.localeCompare(b.title)));
  const loading = publicSearch && remote?.status === "loading" && items.length === 0;
  const failed = publicSearch && remote?.status === "error";

  return (
    <ExtraScreen
      center={
        <SearchField
          value={query}
          onChange={(v) => dispatch(setCalendarQuery(v))}
          placeholder={lang("UI_CAL_SEARCH_PLACEHOLDER")}
          clearLabel={lang("UI_CAL_SEARCH_CLEAR")}
          autoFocus={!preview}
          theme={{ bg: t.card, text: t.text, muted: t.muted, placeholder: t.faint, focus: t.accent, clear: "chip", clearBg: t.raised }}
          className="h-[calc(var(--u)*44)]"
          style={{ boxShadow: t.buttonShadow }}
        />
      }
    >
      {!q ? (
        <StateMessage icon={Search} title={lang("UI_CAL_SEARCH_HINT_TITLE")} desc={lang(boot?.eventsEnabled ? "UI_CAL_SEARCH_HINT_PUBLIC" : "UI_CAL_SEARCH_HINT")} />
      ) : loading ? (
        <Spinner />
      ) : (
        <ExtraList<Item>
          items={items}
          getItemKey={(item) => (item.kind === "day" ? `d${item.day}` : item.ev.key)}
          estimateSize={EVENT_ROW_H}
          gap={8}
          empty={
            failed ? (
              <StateMessage title={lang("UI_CAL_SEARCH_EMPTY_TITLE")} desc={lang(remote?.error ?? "UI_CAL_ERR_FAILED")} onRetry={fetchPublic} />
            ) : (
              <StateMessage icon={SearchX} title={lang("UI_CAL_SEARCH_EMPTY_TITLE")} desc={lang("UI_CAL_SEARCH_EMPTY_DESC", query.trim())} />
            )
          }
          renderItem={(item) =>
            item.kind === "day" ? (
              <p className="px-[calc(var(--u)*4)] pt-[calc(var(--u)*10)] text-[calc(var(--u)*14)] leading-[calc(var(--u)*18)] font-semibold" style={{ color: t.text }}>
                {formatWeekdayShort(item.day)}, {formatDayTitle(item.day)}
              </p>
            ) : (
              <EventRow ev={item.ev} />
            )
          }
        />
      )}
    </ExtraScreen>
  );
}
