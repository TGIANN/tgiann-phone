import { useEffect, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import type { MapPoint } from "@/types/maps";
import { ADMIN, DEAD_ZONE_COLOR, SIGNAL_RINGS, formatDistance, type SignalKind, type SignalSelection, type SignalTower, type SignalZone } from "@/adminEmbed/signal/signalTypes";
import { useT } from "@/adminEmbed/signal/texts";

const ROW_VH = 5.2;
const SCROLL_CLASS = "[&::-webkit-scrollbar]:w-[0.6vh] [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#333333] [&::-webkit-scrollbar-track]:bg-transparent";

type Place = (SignalTower & { kind: "tower" }) | (SignalZone & { kind: "zone" });

/** Left column: the signal-off notice, then the tower / dead zone list with search; a click selects and moves the map. */
export default function SignalSidebar({
  towers,
  zones,
  active,
  here,
  selection,
  onPick,
}: {
  towers: SignalTower[];
  zones: SignalZone[];
  active: boolean | null;
  here: MapPoint | null;
  selection: SignalSelection;
  onPick: (kind: SignalKind, id: string) => void;
}) {
  const t = useT();
  const [tab, setTab] = useState<SignalKind>("tower");
  const [query, setQuery] = useState("");
  const [seen, setSeen] = useState(selection);
  if (seen !== selection) {
    setSeen(selection);
    if (selection && selection.kind !== tab) setTab(selection.kind);
  }
  const [scrollEl, setScrollEl] = useState<HTMLDivElement | null>(null);
  const needle = query.trim().toLowerCase();
  const all: Place[] = tab === "tower" ? towers.map((p) => ({ ...p, kind: "tower" as const })) : zones.map((p) => ({ ...p, kind: "zone" as const }));
  const places = needle ? all.filter((p) => p.label.toLowerCase().includes(needle)) : all;
  // eslint-disable-next-line react-hooks/incompatible-library -- TanStack Virtual is not memo-safe (same as components/VirtualList.tsx)
  const virtualizer = useVirtualizer({ count: places.length, getScrollElement: () => scrollEl, estimateSize: () => (window.innerHeight * ROW_VH) / 100, overscan: 8 });
  const selectedIndex = selection?.kind === tab ? places.findIndex((p) => p.id === selection.id) : -1;

  useEffect(() => {
    if (selectedIndex >= 0) virtualizer.scrollToIndex(selectedIndex, { align: "auto" });
  }, [selectedIndex, virtualizer]);

  const tabs: { kind: SignalKind; label: string; count: number }[] = [
    { kind: "tower", label: t("UI_ADMIN_SIGNAL_TOWERS"), count: towers.length },
    { kind: "zone", label: t("UI_ADMIN_SIGNAL_ZONES"), count: zones.length },
  ];
  const detail = (place: Place) =>
    place.kind === "tower"
      ? `${formatDistance(place.fullRange)} / ${formatDistance(place.maxRange)}`
      : `${t(place.type === "mlo" ? "UI_ADMIN_SIGNAL_TYPE_MLO" : "UI_ADMIN_SIGNAL_TYPE_SPHERE")} · ${t(`UI_ADMIN_SIGNAL_PENALTY_${place.penalty}`)}`;

  return (
    <aside className="flex w-[34vh] shrink-0 flex-col border-r pt-[1.4vh]" style={{ borderColor: ADMIN.border, background: ADMIN.side }}>
      {active === false && (
        <p className="mx-[1.6vh] mb-[1vh] rounded-[0.6vh] px-[1.2vh] py-[1vh] text-[1vh] leading-snug" style={{ background: ADMIN.red15, color: "#ff8a8a" }}>
          {t("UI_ADMIN_SIGNAL_OFF")}
        </p>
      )}
      <div className="mx-[1.6vh] mb-[1vh] flex gap-[0.4vh] rounded-[0.6vh] p-[0.4vh]" style={{ background: ADMIN.inset }}>
        {tabs.map((item) => (
          <button
            key={item.kind}
            type="button"
            onClick={() => setTab(item.kind)}
            className={cn(
              "flex h-[3vh] flex-1 cursor-pointer items-center justify-center gap-[0.6vh] rounded-[0.4vh] text-[1.1vh] transition-colors duration-150",
              tab === item.kind ? "bg-[#2a2a2a] text-white" : "text-[rgba(255,255,255,0.5)] hover:text-white",
            )}
          >
            {item.label}
            <span className="text-[0.95vh] tabular-nums" style={{ color: ADMIN.text50 }}>
              {item.count}
            </span>
          </button>
        ))}
      </div>
      <div className="relative mx-[1.6vh] mb-[1vh]">
        <Search className="pointer-events-none absolute top-1/2 left-[1vh] -translate-y-1/2" style={{ width: "1.2vh", height: "1.2vh", color: ADMIN.text50 }} />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("UI_ADMIN_SIGNAL_SEARCH")}
          maxLength={40}
          className="h-[3.2vh] w-full rounded-[0.4vh] border pr-[1vh] pl-[3vh] text-[1.15vh] text-white outline-none transition-colors duration-150 placeholder:text-[rgba(255,255,255,0.22)] focus:border-[rgba(54,255,159,0.5)]"
          style={{ background: "rgba(34,34,34,0.3)", borderColor: ADMIN.border }}
        />
      </div>
      {places.length === 0 ? (
        <p className="px-[1.6vh] py-[2vh] text-center text-[1.05vh]" style={{ color: ADMIN.text50 }}>
          {t(needle ? "UI_ADMIN_SIGNAL_NO_RESULTS" : tab === "tower" ? "UI_ADMIN_SIGNAL_NO_TOWERS" : "UI_ADMIN_SIGNAL_NO_ZONES")}
        </p>
      ) : (
        <div ref={setScrollEl} className={cn("min-h-0 flex-1 overflow-y-auto px-[0.8vh] pb-[1vh]", SCROLL_CLASS)}>
          <div className="relative w-full" style={{ height: virtualizer.getTotalSize() }}>
            {virtualizer.getVirtualItems().map((item) => {
              const place = places[item.index];
              const selected = selection?.kind === place.kind && selection.id === place.id;
              const distance = here ? Math.hypot(place.x - here.x, place.y - here.y) : null;
              return (
                <button
                  key={`${place.kind}:${place.id}`}
                  type="button"
                  onClick={() => onPick(place.kind, place.id)}
                  className={cn(
                    "absolute top-0 left-0 flex w-full cursor-pointer items-center gap-[1.1vh] rounded-[0.6vh] px-[1vh] text-left transition-colors duration-150",
                    selected ? "bg-[rgba(54,255,159,0.1)]" : "hover:bg-[rgba(255,255,255,0.04)]",
                  )}
                  style={{ height: `${ROW_VH - 0.4}vh`, transform: `translateY(${item.start}px)` }}
                >
                  <span
                    className="size-[1vh] shrink-0"
                    style={{ background: place.kind === "tower" ? SIGNAL_RINGS[0].color : DEAD_ZONE_COLOR, borderRadius: place.kind === "zone" && place.type === "mlo" ? "0.2vh" : "50%" }}
                  />
                  <span className="flex min-w-0 flex-1 flex-col gap-[0.45vh]">
                    <span className="truncate text-[1.15vh] leading-none" style={{ color: selected ? ADMIN.green : ADMIN.text80 }}>
                      {place.label || t("UI_ADMIN_SIGNAL_UNNAMED")}
                    </span>
                    <span className="truncate text-[0.95vh] leading-none" style={{ color: ADMIN.text50 }}>
                      {detail(place)}
                    </span>
                  </span>
                  {distance !== null && (
                    <span className="shrink-0 text-[0.95vh] tabular-nums" style={{ color: ADMIN.text50 }}>
                      {formatDistance(distance)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </aside>
  );
}
