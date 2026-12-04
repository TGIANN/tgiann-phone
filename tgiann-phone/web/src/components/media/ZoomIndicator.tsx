import { AnimatePresence, motion, useTransform, type MotionValue } from "motion/react";
import { Minus, Plus } from "lucide-react";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import Tooltip from "@/components/Tooltip";
import { ZOOM_MAX, ZOOM_MIN } from "@/components/media/useWheelZoom";

interface ZoomIndicatorProps {
  visible: boolean;
  scale: MotionValue<number>;
  zoom: number;
  onStep: (dir: 1 | -1) => void;
  onReset: () => void;
  onHoverChange: (hovered: boolean) => void;
}

const stepButton =
  "flex size-[2.6vh] cursor-pointer items-center justify-center rounded-full text-white transition duration-150 hover:bg-white/15 active:opacity-70";

/** Vertical zoom level pill beside the media frame. */
export default function ZoomIndicator({ visible, scale, zoom, onStep, onReset, onHoverChange }: ZoomIndicatorProps) {
  const anim = useAnim();
  const t = useLang();
  const fill = useTransform(scale, (s) => Math.min(1, Math.max(0, (s - ZOOM_MIN) / (ZOOM_MAX - ZOOM_MIN))));

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="zoomindicator"
          className="pointer-events-auto flex flex-col items-center gap-[1vh]"
          onMouseEnter={() => onHoverChange(true)}
          onMouseLeave={() => onHoverChange(false)}
          onClick={(e) => e.stopPropagation()}
          {...anim.zoomIndicator}
        >
          <div className="flex flex-col items-center gap-[0.8vh] rounded-full bg-[rgba(0,0,0,0.6)] px-[0.7vh] py-[0.8vh]">
            <Tooltip label={t("UI_GAL_ZOOM_IN")} side="right">
              <button onClick={() => onStep(1)} className={stepButton} aria-label={t("UI_GAL_ZOOM_IN")}>
                <Plus className="w-[1.6vh]" strokeWidth={2.4} />
              </button>
            </Tooltip>
            <div className="relative h-[26vh] w-[0.6vh] overflow-hidden rounded-full bg-[rgba(255,255,255,0.15)]">
              <motion.div className="absolute inset-0 origin-bottom rounded-full bg-white will-change-transform" style={{ scaleY: fill }} />
            </div>
            <Tooltip label={t("UI_GAL_ZOOM_OUT")} side="right">
              <button onClick={() => onStep(-1)} className={stepButton} aria-label={t("UI_GAL_ZOOM_OUT")}>
                <Minus className="w-[1.6vh]" strokeWidth={2.4} />
              </button>
            </Tooltip>
          </div>
          <div className="flex items-center gap-[0.5vh]">
            <span className="rounded-full bg-[rgba(0,0,0,0.6)] px-[0.9vh] py-[0.35vh] text-[1.2vh] font-semibold tabular-nums text-white">
              {zoom.toFixed(1)}x
            </span>
            <AnimatePresence>
              {zoom > 1 && (
                <motion.button
                  key="zoomreset"
                  onClick={onReset}
                  className="cursor-pointer rounded-full bg-[rgba(0,0,0,0.6)] px-[0.9vh] py-[0.35vh] text-[1.2vh] font-medium text-white/80 transition-colors duration-150 hover:bg-black/80 hover:text-white"
                  {...anim.popIn}
                >
                  {t("UI_GAL_ZOOM_RESET")}
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
