import { motion } from "motion/react";
import { ChevronUp, X } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import IconButton from "@/components/common/IconButton";
import { formatDistance, formatDuration } from "@/lib/maps/format";
import { MAPS_NAV_H } from "@/components/apps/maps/BottomNav";
import type { MapsTheme } from "@/components/apps/maps/mapsTheme";
import { useArrival } from "@/components/apps/maps/route/useArrival";

/** Bottom bar of the route screen (Figma 36:1994): end route, time left, distance and arrival, details. */
export default function RouteBar({ t, onEnd, onDetails }: { t: MapsTheme; onEnd: () => void; onDetails: () => void }) {
  const lang = useLang();
  const anim = useAnim();
  const eta = useAppSelector((s) => s.maps.route.eta);
  const distance = useAppSelector((s) => s.maps.route.distance);
  const approximate = useAppSelector((s) => s.maps.route.approximate === true);
  const arrival = useArrival(eta);

  const time = eta !== undefined ? formatDuration(eta, lang) : lang("UI_MAPS_CALCULATING");
  const dist = distance !== undefined ? formatDistance(distance, lang) : undefined;
  const detail = [dist && (approximate ? lang("UI_MAPS_APPROX", dist) : dist), arrival ? lang("UI_MAPS_ARRIVE_AT", arrival) : undefined].filter(Boolean).join(" · ");
  const round = { background: t.panel, boxShadow: `${t.sheen}, 0 0 0 1px ${t.divider}`, color: t.text };

  return (
    <motion.div
      {...anim.mapsCard}
      className="pointer-events-auto absolute inset-x-0 bottom-0 flex items-start justify-between px-[calc(var(--u)*16)] pt-[calc(var(--u)*14)]"
      style={{ height: `calc(var(--u) * ${MAPS_NAV_H})`, background: t.navBg, boxShadow: t.navShadow }}
    >
      <IconButton label={lang("UI_MAPS_END_ROUTE")} size={44} side="top" onClick={onEnd} style={round}>
        <X className="size-[calc(var(--u)*22)]" strokeWidth={1.8} />
      </IconButton>
      <div className="flex min-w-0 flex-col items-center text-center">
        <span className="text-[calc(var(--u)*16)] leading-[calc(var(--u)*24)] font-semibold whitespace-nowrap" style={{ color: t.text }}>
          {time}
        </span>
        <span className="max-w-[calc(var(--u)*220)] truncate text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]" style={{ color: t.muted }}>
          {detail}
        </span>
      </div>
      <IconButton label={lang("UI_MAPS_ROUTE_DETAILS")} size={44} side="top" onClick={onDetails} style={round}>
        <ChevronUp className="size-[calc(var(--u)*22)]" strokeWidth={1.8} />
      </IconButton>
    </motion.div>
  );
}
