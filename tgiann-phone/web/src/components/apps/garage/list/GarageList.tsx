import { useRef, useState } from "react";
import { useDebouncedValue } from "@tanstack/react-pacer/debouncer";
import { useLang } from "@/hooks/useLang";
import { uPx } from "@/lib/phoneUnits";
import VirtualList from "@/components/VirtualList";
import SearchField from "@/components/common/SearchField";
import FilterChips from "@/components/apps/garage/list/FilterChips";
import SortMenu from "@/components/apps/garage/list/SortMenu";
import VehicleCard, { CARD_H } from "@/components/apps/garage/list/VehicleCard";
import ListStates, { type ListStateKind } from "@/components/apps/garage/list/ListStates";
import { useVehicleFilter } from "@/components/apps/garage/list/useVehicleFilter";
import { loadGarage, openVehicle, setGarageFilter, setGarageSort, useGarage } from "@/components/apps/garage/garageStore";
import type { GarageTheme } from "@/components/apps/garage/garageTheme";
import type { PhoneVehicle } from "@/components/apps/garage/garageTypes";

type Row = { kind: "controls" } | { kind: "vehicle"; v: PhoneVehicle } | { kind: "state"; state: ListStateKind };

/** Fixed title bar height: status bar + large title row. */
const TOP = 104;
const CONTROLS_H = 104;

/** Fleet list: large title with sort, then search and state filters that scroll away with the cards. */
export default function GarageList({ t }: { t: GarageTheme }) {
  const lang = useLang();
  const rootRef = useRef<HTMLDivElement>(null);
  const edgeRef = useRef<HTMLDivElement>(null);
  const status = useGarage((s) => s.status);
  const vehicles = useGarage((s) => s.vehicles);
  const labels = useGarage((s) => s.labels);
  const filter = useGarage((s) => s.filter);
  const sort = useGarage((s) => s.sort);
  const imageUrl = useGarage((s) => s.imageUrl);
  const valetEnabled = useGarage((s) => s.valet?.enabled === true);
  const [search, setSearch] = useState("");
  const [query] = useDebouncedValue(search, { wait: 150 });
  const { rows, counts } = useVehicleFilter(vehicles, labels, filter, sort, query);

  const onOpen = (plate: string, image: HTMLElement | null) => {
    const root = rootRef.current?.getBoundingClientRect();
    const rect = image?.getBoundingClientRect();
    const k = uPx();
    openVehicle(plate, root && rect ? { x: (rect.left - root.left) / k, y: (rect.top - root.top) / k, w: rect.width / k, h: rect.height / k } : null);
  };

  const state: ListStateKind | null =
    status === "ready" ? (vehicles.length === 0 ? "empty" : rows.length === 0 ? "nomatch" : null) : status === "error" ? "error" : "loading";
  const items: Row[] = [{ kind: "controls" }, ...(state ? [{ kind: "state" as const, state }] : rows.map((v) => ({ kind: "vehicle" as const, v })))];

  const renderRow = (row: Row) => {
    if (row.kind === "state") return <ListStates kind={row.state} t={t} onRetry={() => void loadGarage()} />;
    if (row.kind === "vehicle") return <VehicleCard v={row.v} t={t} labels={labels} imageUrl={imageUrl} valetEnabled={valetEnabled} onOpen={onOpen} />;
    return (
      <div className="flex flex-col gap-[calc(var(--u)*12)] pb-[calc(var(--u)*16)]" style={{ height: `calc(var(--u) * ${CONTROLS_H})` }}>
        <SearchField
          value={search}
          onChange={setSearch}
          placeholder={lang("UI_GARAGE_SEARCH")}
          clearLabel={lang("UI_GARAGE_CLEAR_SEARCH")}
          theme={{ bg: t.dark ? t.control : t.card, text: t.text, muted: t.muted, placeholder: t.faint, focus: t.accent, clear: "chip", clearBg: t.dark ? "rgba(255,255,255,0.12)" : "rgba(17,24,39,0.08)" }}
          className="mx-[calc(var(--u)*16)] shrink-0"
        />
        <FilterChips value={filter} counts={counts} onChange={setGarageFilter} t={t} />
      </div>
    );
  };

  return (
    <div ref={rootRef} className="absolute inset-0" style={{ background: t.bg }}>
      <VirtualList<Row>
        items={items}
        getItemKey={(row) => (row.kind === "vehicle" ? row.v.plate : row.kind === "state" ? `state-${row.state}` : "controls")}
        estimateSize={CARD_H}
        paddingStart={TOP}
        paddingEnd={40}
        className="ph-scroll absolute inset-0"
        onScroll={(e) => {
          if (edgeRef.current) edgeRef.current.style.opacity = String(Math.min(1, e.currentTarget.scrollTop / 24));
        }}
        renderItem={renderRow}
      />
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10" style={{ height: `calc(var(--u) * ${TOP})`, background: t.bg }}>
        <h1 className="absolute bottom-[calc(var(--u)*8)] left-[calc(var(--u)*20)] text-[calc(var(--u)*32)] leading-[calc(var(--u)*38)] font-bold tracking-[-0.02em]" style={{ color: t.text }}>
          {lang("UI_GARAGE_TITLE")}
        </h1>
        <div ref={edgeRef} className="absolute inset-x-0 top-full h-[calc(var(--u)*16)] opacity-0" style={{ background: `linear-gradient(180deg, ${t.bg}, ${t.bg}00)` }} />
      </div>
      <SortMenu value={sort} onChange={setGarageSort} t={t} />
    </div>
  );
}
