import { useRef, useState } from "react";
import { animate, useMotionValue } from "motion/react";
import { useAnim } from "@/lib/anim";
import { rubberBand } from "@/lib/rubberBand";

/** Card spacing in u (a card is 390 * GALLERY_SCALE wide). */
export const GALLERY_STEP = 272;
/** How far the center card rises to show its delete button, in u. */
export const GALLERY_LIFT = 110;
const AXIS_PX = 8;
const PAGE_U = 60;
const WHEEL_MS = 320;

/** Gallery gestures: sideways drag or the wheel pages between cards (the track follows the pointer), dragging the
 *  center card up lifts it over its delete button. Pointer math is in u, measured once per press. */
export function useGalleryDrag(count: number, initial: number) {
  const anim = useAnim();
  const [at, setAt] = useState(initial);
  const [lifted, setLifted] = useState(false);
  const x = useMotionValue(-initial * GALLERY_STEP);
  const lift = useMotionValue(0);
  const press = useRef<{ x: number; y: number; u: number; axis: "x" | "y" | null; card: boolean } | null>(null);
  const moved = useRef(false);
  const wheelAt = useRef(0);
  const index = Math.min(at, Math.max(0, count - 1));

  const goTo = (next: number) => {
    const i = Math.min(count - 1, Math.max(0, next));
    setAt(i);
    setLifted(false);
    animate(lift, 0, anim.homeFx.pagerSnap);
    animate(x, -i * GALLERY_STEP, anim.homeFx.pagerSnap);
  };

  const setLift = (open: boolean) => {
    setLifted(open);
    animate(lift, open ? -GALLERY_LIFT : 0, anim.homeFx.pagerSnap);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest("[data-gallery-nodrag]")) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const card = (e.target as HTMLElement).closest("[data-gallery-card]")?.getAttribute("data-gallery-card") === String(index);
    press.current = { x: e.clientX, y: e.clientY, u: rect.width / 390, axis: null, card };
    moved.current = false;
  };

  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const p = press.current;
    if (!p) return;
    const dx = (e.clientX - p.x) / p.u;
    const dy = (e.clientY - p.y) / p.u;
    if (!p.axis) {
      if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < AXIS_PX) return;
      p.axis = Math.abs(dx) > Math.abs(dy) || !p.card ? "x" : "y";
      moved.current = true;
    }
    if (p.axis === "x") x.set(rubberBand(-index * GALLERY_STEP + dx, -(count - 1) * GALLERY_STEP, 0, 0.4, 0.4));
    else lift.set(rubberBand((lifted ? -GALLERY_LIFT : 0) + dy, -GALLERY_LIFT, 0, 0.3, 0.2));
  };

  const onPointerUp = (e: React.PointerEvent<HTMLElement>) => {
    const p = press.current;
    press.current = null;
    if (!p?.axis) return;
    const dx = (e.clientX - p.x) / p.u;
    const dy = (e.clientY - p.y) / p.u;
    if (p.axis === "x") goTo(index + (dx < -PAGE_U ? 1 : dx > PAGE_U ? -1 : 0));
    else setLift((lifted ? -GALLERY_LIFT : 0) + dy < -GALLERY_LIFT / 2);
  };

  const onWheel = (e: React.WheelEvent) => {
    const now = performance.now();
    if (now - wheelAt.current < WHEEL_MS) return;
    wheelAt.current = now;
    goTo(index + (e.deltaY + e.deltaX > 0 ? 1 : -1));
  };

  /** A press that turned into a drag must not also click the card under it. */
  const wasDrag = () => moved.current;

  return { index, x, lift, lifted, goTo, setLift, wasDrag, handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp, onPointerLeave: onPointerUp, onWheel } };
}
