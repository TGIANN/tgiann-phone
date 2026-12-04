import { useRef, type MouseEvent } from "react";
import { animate, useMotionValue, type PanInfo } from "motion/react";
import { useAnim } from "@/lib/anim";
import { rubberBand } from "@/lib/rubberBand";
import { uPx } from "@/lib/phoneUnits";

/** Projected travel past which a release dismisses, in u. */
const DISMISS_U = 70;
/** Upward pull runs at this share of the pointer. */
const UP_ELASTIC = 0.15;
/** Momentum projection with a snappy deceleration (d = 0.99): v px/s travels about v / 10 px more. */
const project = (velocity: number) => ((velocity / 1000) * 0.99) / (1 - 0.99);

/**
 * Drag-down-to-dismiss for a card resting on the bottom edge: 1:1 tracking down, rubber band up, the release
 * projects the velocity (a quick flick dismisses from a short pull), otherwise springs back carrying the velocity.
 * A grab during the spring picks the card up where it is. Clicks that end a drag are swallowed.
 */
export function useCardDrag(onDismiss: () => void) {
  const anim = useAnim();
  const y = useMotionValue(0);
  const from = useRef(0);
  const dragged = useRef(false);

  return {
    y,
    onPanStart: () => {
      y.stop();
      from.current = y.get();
      dragged.current = true;
    },
    onPan: (_: PointerEvent, info: PanInfo) => y.set(rubberBand(from.current + info.offset.y, 0, 0, UP_ELASTIC, 1)),
    onPanEnd: (_: PointerEvent, info: PanInfo) => {
      const v = info.velocity.y;
      const at = y.get();
      if (v > -50 && at + project(v) > DISMISS_U * uPx()) {
        animate(y, at + 240 * uPx(), { type: "spring", stiffness: 380, damping: 40, velocity: v });
        onDismiss();
      } else {
        animate(y, 0, anim.dragRelease(v));
      }
      window.setTimeout(() => {
        dragged.current = false;
      }, 0);
    },
    onClickCapture: (e: MouseEvent) => {
      if (!dragged.current) return;
      e.preventDefault();
      e.stopPropagation();
    },
  };
}
