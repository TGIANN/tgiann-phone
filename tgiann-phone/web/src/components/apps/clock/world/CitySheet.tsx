import { useMemo, useState, type CSSProperties } from "react";
import { Check, SearchX } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import Sheet from "@/components/Sheet";
import VirtualList from "@/components/VirtualList";
import SearchField from "@/components/common/SearchField";
import EmptyState from "@/components/common/EmptyState";
import { useNowMinute } from "@/components/home/widgets/calendarModel";
import { clockParts, useClockLocale } from "@/components/apps/clock/clockFormat";
import { openClockSheet, useClockStore } from "@/components/apps/clock/clockStore";
import { addCity } from "@/components/apps/clock/clockActions";
import { WORLD_CITIES, type WorldCity } from "@/components/apps/clock/world/cities";
import { cityClock } from "@/components/apps/clock/world/cityTime";
import type { ClockTheme } from "@/components/apps/clock/clockTheme";

const SHEET_H = 720;
/** Title row (60u) + this search row = the list top (116u). */
const SEARCH_H = 56;

const fold = (text: string) => text.toLocaleLowerCase("en-US").normalize("NFD").replace(/[̀-ͯ]/g, "");

/** City picker: search by city or country, each row shows the city's time; cities already added are checked. */
export default function CitySheet({ t }: { t: ClockTheme }) {
  const lang = useLang();
  const loc = useClockLocale();
  const now = useNowMinute();
  const open = useClockStore((s) => s.sheet?.kind === "city");
  const added = useClockStore((s) => s.cities);
  const [query, setQuery] = useState("");

  const items = useMemo(() => {
    const q = fold(query.trim());
    return q ? WORLD_CITIES.filter((c) => fold(c.name).includes(q) || fold(c.country).includes(q)) : WORLD_CITIES;
  }, [query]);

  const close = () => {
    openClockSheet(null);
    setQuery("");
  };

  const row = (city: WorldCity) => {
    const has = added.includes(city.id);
    const clock = cityClock(city.tz, now);
    const parts = clock ? clockParts(clock.hour, clock.minute, loc.hour12, lang) : null;
    return (
      <button
        type="button"
        disabled={has}
        onClick={() => {
          addCity(city.id);
          close();
        }}
        className="flex h-[calc(var(--u)*56)] w-full cursor-pointer items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*12)] px-[calc(var(--u)*12)] text-left transition-colors duration-150 hover:bg-[var(--row-hover)] disabled:cursor-default disabled:hover:bg-transparent"
        style={{ "--row-hover": t.field } as CSSProperties}
      >
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-medium" style={{ color: t.text }}>
            {city.name}
          </span>
          <span className="truncate text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)]" style={{ color: t.faint }}>
            {city.country}
          </span>
        </span>
        {parts && (
          <span className="shrink-0 text-[calc(var(--u)*14)] tabular-nums" style={{ color: t.muted }}>
            {parts.time}
            {parts.period ? ` ${parts.period}` : ""}
          </span>
        )}
        {has && <Check className="size-[calc(var(--u)*18)] shrink-0" strokeWidth={2.6} style={{ color: t.accent }} />}
      </button>
    );
  };

  return (
    <Sheet
      open={open}
      onClose={close}
      height={SHEET_H}
      title={lang("UI_CLOCK_CHOOSE_CITY")}
      theme="clock"
      background={t.sheet}
      header={
        <div className="px-[calc(var(--u)*16)]" style={{ height: `calc(var(--u) * ${SEARCH_H})` }}>
          <SearchField value={query} onChange={setQuery} placeholder={lang("UI_CLOCK_SEARCH_CITY")} theme={t.search} clearLabel={lang("UI_CLOCK_CLEAR")} autoFocus />
        </div>
      }
    >
      <VirtualList<WorldCity>
        items={items}
        estimateSize={56}
        paddingEnd={24}
        getItemKey={(c) => c.id}
        renderItem={row}
        empty={<EmptyState icon={SearchX} theme={{ chip: t.field, text: t.text, muted: t.muted }} title={lang("UI_CLOCK_NO_CITY")} className="pt-[calc(var(--u)*40)]" />}
        className="absolute inset-x-[calc(var(--u)*6)] top-[calc(var(--u)*116)] bottom-0"
      />
    </Sheet>
  );
}
