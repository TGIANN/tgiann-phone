import { motion } from "motion/react";
import { ArrowUp, CornerUpLeft, CornerUpRight, Navigation2, Undo2, type LucideIcon } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import type { RouteTurn } from "@/types/maps";
import { formatDistance } from "@/lib/maps/format";
import type { MapsTheme } from "@/components/apps/maps/mapsTheme";

const TURN_ICON: Record<RouteTurn, LucideIcon> = { left: CornerUpLeft, right: CornerUpRight, straight: ArrowUp, uturn: Undo2 };
const TURN_KEY: Record<RouteTurn, string> = { left: "UI_MAPS_TURN_LEFT", right: "UI_MAPS_TURN_RIGHT", straight: "UI_MAPS_STRAIGHT", uturn: "UI_MAPS_UTURN" };

/** Next manoeuvre card (Figma 36:1958): turn glyph, the street, the turn and its distance. */
export default function TurnBanner({ t }: { t: MapsTheme }) {
  const lang = useLang();
  const anim = useAnim();
  const turn = useAppSelector((s) => s.maps.route.turn ?? null);
  const turnDistance = useAppSelector((s) => s.maps.route.turnDistance);
  const routeStreet = useAppSelector((s) => s.maps.route.street);
  const street = useAppSelector((s) => s.maps.position?.street);
  const zone = useAppSelector((s) => s.maps.position?.zone);
  const calculating = useAppSelector((s) => s.maps.route.distance === undefined);

  const Icon = turn ? TURN_ICON[turn] : Navigation2;
  const title = routeStreet || street || lang("UI_MAPS_ROUTE_ACTIVE");
  const subtitle = calculating
    ? lang("UI_MAPS_CALCULATING")
    : turn
      ? [lang(TURN_KEY[turn]), turnDistance !== undefined ? lang("UI_MAPS_IN_DISTANCE", formatDistance(turnDistance, lang)) : undefined].filter(Boolean).join(" ")
      : (zone ?? "");

  return (
    <motion.div
      {...anim.mapsTop}
      className="pointer-events-auto absolute top-[calc(var(--u)*120)] left-[calc(var(--u)*16)] flex max-w-[calc(var(--u)*300)] min-w-[calc(var(--u)*183)] items-center gap-[calc(var(--u)*8)] rounded-[calc(var(--u)*12)] py-[calc(var(--u)*12)] pr-[calc(var(--u)*16)] pl-[calc(var(--u)*12)]"
      style={{ background: t.panel, boxShadow: t.panelShadow }}
      aria-live="polite"
    >
      <Icon className="size-[calc(var(--u)*24)] shrink-0" color={t.text} strokeWidth={2} />
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-[calc(var(--u)*16)] leading-[calc(var(--u)*20)] font-medium" style={{ color: t.text }}>
          {title}
        </span>
        <span className="truncate text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] tracking-[0.04em]" style={{ color: t.muted }}>
          {subtitle}
        </span>
      </span>
    </motion.div>
  );
}
