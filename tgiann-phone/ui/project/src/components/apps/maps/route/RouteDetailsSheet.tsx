import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import Sheet, { SHEET_TITLE_H } from "@/components/Sheet";
import { formatDistance, formatDuration } from "@/lib/maps/format";
import { useMapsUi } from "@/components/apps/maps/mapsUi";
import type { MapsTheme } from "@/components/apps/maps/mapsTheme";
import { useArrival } from "@/components/apps/maps/route/useArrival";

interface RouteDetailsSheetProps {
  open: boolean;
  t: MapsTheme;
  onClose: () => void;
  onEnd: () => void;
}

/** Route facts behind the chevron: destination, distance, time, arrival and where the player is now. */
export default function RouteDetailsSheet({ open, t, onClose, onEnd }: RouteDetailsSheetProps) {
  const lang = useLang();
  const route = useAppSelector((s) => s.maps.route);
  const position = useAppSelector((s) => s.maps.position);
  const label = useMapsUi((s) => s.routeLabel);
  const arrival = useArrival(route.eta);

  const rows: [string, string | undefined][] = [
    ["UI_MAPS_DESTINATION", label ?? undefined],
    ["UI_MAPS_DISTANCE", route.distance !== undefined ? (route.approximate ? lang("UI_MAPS_APPROX", formatDistance(route.distance, lang)) : formatDistance(route.distance, lang)) : undefined],
    ["UI_MAPS_TIME", route.eta !== undefined ? formatDuration(route.eta, lang) : undefined],
    ["UI_MAPS_ARRIVAL", arrival ?? undefined],
    ["UI_MAPS_CURRENT_STREET", position?.street],
    ["UI_MAPS_AREA", position?.zone],
    ["UI_MAPS_POSTAL_CODE", position?.postal],
  ];

  return (
    <Sheet open={open} onClose={onClose} title={lang("UI_MAPS_ROUTE_DETAILS")} theme="maps" zClass="z-40">
      <div className="flex flex-col px-[calc(var(--u)*20)] pb-[calc(var(--u)*34)]" style={{ paddingTop: `calc(var(--u) * ${SHEET_TITLE_H})` }}>
        {rows
          .filter((row): row is [string, string] => !!row[1])
          .map(([key, value]) => (
            <div key={key} className="flex h-[calc(var(--u)*44)] items-center justify-between gap-[calc(var(--u)*16)] border-b" style={{ borderColor: t.divider }}>
              <span className="shrink-0 text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]" style={{ color: t.muted }}>
                {lang(key)}
              </span>
              <span className="truncate text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-medium" style={{ color: t.text }}>
                {value}
              </span>
            </div>
          ))}
        <button
          type="button"
          onClick={() => {
            onClose();
            onEnd();
          }}
          className="mt-[calc(var(--u)*20)] flex h-[calc(var(--u)*46)] cursor-pointer items-center justify-center rounded-full text-[calc(var(--u)*15)] leading-[calc(var(--u)*22)] font-semibold transition duration-150 hover:opacity-90 active:scale-97"
          style={{ background: "#ff3b30", color: "#ffffff" }}
        >
          {lang("UI_MAPS_END_ROUTE")}
        </button>
      </div>
    </Sheet>
  );
}
