import { useState } from "react";
import { motion } from "motion/react";
import { ChevronLeft, Compass } from "lucide-react";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import IconButton from "@/components/common/IconButton";
import { setMapsUi, useMapsUi } from "@/components/apps/maps/mapsUi";
import { endRoute } from "@/components/apps/maps/routeActions";
import { MAPS_ACCENT, type MapsTheme } from "@/components/apps/maps/mapsTheme";
import { MAPS_NAV_H } from "@/components/apps/maps/BottomNav";
import TurnBanner from "@/components/apps/maps/route/TurnBanner";
import RouteBar from "@/components/apps/maps/route/RouteBar";
import RouteDetailsSheet from "@/components/apps/maps/route/RouteDetailsSheet";

/** Route screen over the map (Figma 36:1942 / 36:2003): back, next turn, follow compass, the route bar and its details. */
export default function RouteScreen({ t }: { t: MapsTheme }) {
  const lang = useLang();
  const anim = useAnim();
  const following = useMapsUi((s) => s.following);
  const [details, setDetails] = useState(false);

  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      <motion.div {...anim.mapsTop} className="pointer-events-auto absolute top-[calc(var(--u)*60)] left-[calc(var(--u)*16)]">
        <IconButton label={lang("UI_MAPS_BACK")} size={40} side="right" onClick={() => setMapsUi({ routeView: false, following: false })} style={{ background: t.panel, boxShadow: `${t.sheen}, ${t.panelShadow}`, color: t.text }}>
          <ChevronLeft className="size-[calc(var(--u)*24)]" strokeWidth={1.8} />
        </IconButton>
      </motion.div>
      <TurnBanner t={t} />
      <motion.div {...anim.mapsCard} className="pointer-events-auto absolute right-[calc(var(--u)*16)]" style={{ bottom: `calc(var(--u) * ${MAPS_NAV_H + 66})` }}>
        <IconButton
          label={lang(following ? "UI_MAPS_FOLLOW_OFF" : "UI_MAPS_FOLLOW")}
          size={40}
          side="left"
          aria-pressed={following}
          onClick={() => setMapsUi({ following: !following })}
          style={{ background: t.dark ? t.panel : t.control, boxShadow: t.panelShadow, color: following ? MAPS_ACCENT : t.text }}
        >
          <Compass className="size-[calc(var(--u)*22)]" strokeWidth={1.8} />
        </IconButton>
      </motion.div>
      <RouteBar t={t} onEnd={endRoute} onDetails={() => setDetails(true)} />
      <RouteDetailsSheet open={details} t={t} onClose={() => setDetails(false)} onEnd={endRoute} />
    </div>
  );
}
