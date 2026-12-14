import { motion } from "motion/react";
import { faHandPointer } from "@fortawesome/free-solid-svg-icons";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { FaIcon } from "@/components/ui/FaIcon";
import { MAPS_ACCENT, type MapsTheme } from "@/components/apps/maps/mapsTheme";

/** First-run hint over the map: a click drops a pin. Gone after the first pin (usePinHintSeen). */
export default function PinHint({ t }: { t: MapsTheme }) {
  const lang = useLang();
  const anim = useAnim();
  return (
    <motion.div
      {...anim.mapsPreview}
      className="pointer-events-none absolute bottom-[calc(var(--u)*64)] left-[calc(var(--u)*16)] flex max-w-[calc(var(--u)*270)] items-center gap-[calc(var(--u)*8)] rounded-full py-[calc(var(--u)*8)] pr-[calc(var(--u)*14)] pl-[calc(var(--u)*8)] origin-bottom-left"
      style={{ background: t.sheet, boxShadow: t.panelShadow, color: t.text }}
    >
      <span className="flex size-[calc(var(--u)*26)] shrink-0 items-center justify-center rounded-full" style={{ background: MAPS_ACCENT }}>
        <FaIcon icon={faHandPointer} className="size-[calc(var(--u)*12)]" style={{ color: "#ffffff" }} />
      </span>
      <span className="text-[calc(var(--u)*13)] leading-[calc(var(--u)*17)] font-medium">{lang("UI_MAPS_TAP_HINT")}</span>
    </motion.div>
  );
}
