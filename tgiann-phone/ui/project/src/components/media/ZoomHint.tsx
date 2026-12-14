import { useLayoutEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Mouse } from "lucide-react";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";

interface ZoomHintProps {
  pos: { x: number; y: number } | null;
}

/** Cursor-side pill teaching the wheel zoom; offset 2vh below-right, kept inside the viewport. */
export default function ZoomHint({ pos }: ZoomHintProps) {
  const anim = useAnim();
  const t = useLang();
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !pos) return;
    const vh = window.innerHeight / 100;
    const margin = vh;
    const left = Math.min(pos.x + 2 * vh, window.innerWidth - el.offsetWidth - margin);
    const top = Math.min(pos.y + 2 * vh, window.innerHeight - el.offsetHeight - margin);
    el.style.left = `${Math.max(margin, left)}px`;
    el.style.top = `${Math.max(margin, top)}px`;
  }, [pos]);

  return (
    <AnimatePresence>
      {pos && (
        <motion.div
          ref={ref}
          key="zoomhint"
          className="pointer-events-none fixed z-50 flex origin-top-left items-center gap-[0.7vh] whitespace-nowrap rounded-full bg-[rgba(0,0,0,0.75)] py-[0.6vh] pl-[0.9vh] pr-[1.2vh] text-[1.3vh] font-medium text-white shadow-[0_0.4vh_1.6vh_rgba(0,0,0,0.35)]"
          style={{ left: pos.x, top: pos.y }}
          {...anim.popIn}
        >
          <Mouse className="w-[1.7vh]" strokeWidth={2} />
          <span>{t("UI_GAL_ZOOM_HINT")}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
