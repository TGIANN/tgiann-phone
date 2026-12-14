import { motion } from "motion/react";
import { ChevronRight, Navigation2 } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { formatDistance, formatDuration } from "@/lib/maps/format";
import { setMapsUi } from "@/components/apps/maps/mapsUi";
import { MAPS_ACCENT, type MapsTheme } from "@/components/apps/maps/mapsTheme";

/** Way back to the route screen while a route runs and the explore view is open. */
export default function RoutePill({ t }: { t: MapsTheme }) {
  const lang = useLang();
  const anim = useAnim();
  const eta = useAppSelector((s) => s.maps.route.eta);
  const distance = useAppSelector((s) => s.maps.route.distance);
  const detail = [eta !== undefined ? formatDuration(eta, lang) : undefined, distance !== undefined ? formatDistance(distance, lang) : undefined].filter(Boolean).join(" · ");

  return (
    <motion.button
      {...anim.mapsTop}
      // Motion owns this element's opacity: a CSS hover opacity would lose to its inline style
      whileHover={{ opacity: 0.9 }}
      type="button"
      onClick={() => setMapsUi({ routeView: true, following: true })}
      className="pointer-events-auto absolute top-[calc(var(--u)*116)] left-[calc(var(--u)*16)] flex h-[calc(var(--u)*40)] max-w-[calc(var(--u)*300)] cursor-pointer items-center gap-[calc(var(--u)*8)] rounded-full pr-[calc(var(--u)*10)] pl-[calc(var(--u)*6)]"
      style={{ background: t.panel, boxShadow: t.panelShadow, color: t.text }}
    >
      <span className="flex size-[calc(var(--u)*28)] shrink-0 items-center justify-center rounded-full" style={{ background: MAPS_ACCENT }}>
        <Navigation2 className="size-[calc(var(--u)*15)]" color="#ffffff" fill="#ffffff" strokeWidth={2} />
      </span>
      <span className="truncate text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] font-semibold">{lang("UI_MAPS_ROUTE_ACTIVE")}</span>
      {detail && (
        <span className="truncate text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ color: t.muted }}>
          {detail}
        </span>
      )}
      <ChevronRight className="size-[calc(var(--u)*16)] shrink-0" color={t.muted} strokeWidth={2} />
    </motion.button>
  );
}
