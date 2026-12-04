import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { motion } from "motion/react";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import RemoteImage from "@/components/RemoteImage";
import ZoomIndicator from "@/components/media/ZoomIndicator";
import ZoomHint from "@/components/media/ZoomHint";
import { useWheelZoom } from "@/components/media/useWheelZoom";
import { markZoomUsed, useZoomHint } from "@/components/media/useZoomHint";

const INDICATOR_IDLE_MS = 1200;

interface ZoomableImageProps {
  url: string;
  orientation?: string;
  /** Prev/next arrows sit beside the frame, the zoom pill moves past them. */
  hasArrows: boolean;
}

/** Fullscreen image with wheel zoom toward the cursor, drag to pan and double-click toggle. */
export default function ZoomableImage({ url, orientation, hasArrows }: ZoomableImageProps) {
  const anim = useAnim();
  const t = useLang();
  const frameRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);
  const hovered = useRef(false);
  const idleTimer = useRef<number | undefined>(undefined);

  const armIdle = useCallback(() => {
    window.clearTimeout(idleTimer.current);
    idleTimer.current = window.setTimeout(() => {
      if (!hovered.current) setActive(false);
    }, INDICATOR_IDLE_MS);
  }, []);

  const hint = useZoomHint();
  const hideHint = hint.hide;

  const onZoom = useCallback(() => {
    markZoomUsed();
    hideHint();
    setActive(true);
    armIdle();
  }, [armIdle, hideHint]);

  useEffect(() => () => window.clearTimeout(idleTimer.current), []);

  const zoom = useWheelZoom(frameRef, anim.zoomFollow, anim.dur(1) === 0, onZoom);

  const onHoverChange = (h: boolean) => {
    hovered.current = h;
    if (!h) armIdle();
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    zoom.handlers.onPointerMove(e);
    hint.onPointerMove(e, zoom.zoom > 1);
  };

  const fixed = orientation === "portrait" || orientation === "square";
  const frameSize = orientation === "portrait" ? "h-[62vh] w-[28.6vh]" : orientation === "square" ? "size-[62vh]" : "";

  return (
    <div className="relative">
      <div
        ref={frameRef}
        className={cn(
          "relative touch-none overflow-hidden rounded-[1.85vh] [clip-path:inset(0_round_1.85vh)]",
          frameSize,
          zoom.zoom > 1 && (zoom.dragging ? "cursor-grabbing" : "cursor-grab")
        )}
        {...zoom.handlers}
        onPointerMove={onPointerMove}
        onPointerLeave={hint.hide}
        onWheelCapture={hint.hide}
      >
        <motion.div className={cn("will-change-transform", fixed && "size-full")} style={{ scale: zoom.scale, x: zoom.x, y: zoom.y }}>
          <RemoteImage personal
            src={url}
            className={fixed ? "block size-full object-cover" : "block max-h-[62vh] max-w-[90vw] object-contain"}
            fallbackClassName={fixed ? undefined : "h-[40vh] w-[60vh]"}
            iconSize={48}
            label={t("UI_IMAGE_UNAVAILABLE")}
          />
        </motion.div>
      </div>
      <div className={cn("pointer-events-none absolute inset-y-0 left-full flex items-center", hasArrows ? "pl-[8.6vh]" : "pl-[1.6vh]")}>
        <ZoomIndicator
          visible={active && zoom.zoom > 1}
          scale={zoom.scale}
          zoom={zoom.zoom}
          onStep={zoom.step}
          onReset={zoom.reset}
          onHoverChange={onHoverChange}
        />
      </div>
      <ZoomHint pos={hint.pos} />
    </div>
  );
}
