import { useEffect, useRef, useState } from "react";
import { animate, useMotionValue, type PanInfo, type Transition } from "motion/react";
import { rubberBand } from "@/lib/rubberBand";

/** Paging: one slide per release. A flick past this speed (px/s) or a drag past this share of a step turns the page. */
const FLICK_VELOCITY = 350;
const DRAG_THRESHOLD = 0.25;
/** Rubber band past the first and last slide. */
const EDGE_ELASTIC = 0.18;

interface SnapCarouselOptions<T extends HTMLElement> {
  count: number;
  index: number;
  /** Called on every release with the settled index, and by `go`. */
  onIndexChange: (index: number) => void;
  /** Physics spring; the release velocity is added on top. */
  transition: Transition;
  /** Distance between two neighbouring snap points, read on resize. Keep it stable (module level). */
  measure: (viewport: T) => number;
}

/** Pan-driven track: 1:1 while dragging, rubber band at the ends, one-step snap on release with velocity handoff, interruptible. */
export function useSnapCarousel<T extends HTMLElement>({ count, index, onIndexChange, transition, measure }: SnapCarouselOptions<T>) {
  const viewport = useRef<T>(null);
  const x = useMotionValue(0);
  const [step, setStep] = useState(0);
  const dragged = useRef(false);
  const panFrom = useRef(0);

  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setStep(measure(el)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure, count]);

  // An index change from anywhere (release, wheel, keys, outside selection) moves the same track
  useEffect(() => {
    if (!step) return;
    const controls = animate(x, -index * step, transition);
    return () => controls.stop();
  }, [index, step, x, transition]);

  const clamp = (i: number) => Math.max(0, Math.min(count - 1, i));

  const settle = (info: PanInfo) => {
    if (!step) return;
    let delta = 0;
    if (info.velocity.x <= -FLICK_VELOCITY || info.offset.x <= -step * DRAG_THRESHOLD) delta = 1;
    else if (info.velocity.x >= FLICK_VELOCITY || info.offset.x >= step * DRAG_THRESHOLD) delta = -1;
    const next = clamp(index + delta);
    // Release velocity hands over to the spring; the index change re-targets the same value without a jump
    animate(x, -next * step, { ...transition, velocity: info.velocity.x });
    onIndexChange(next);
  };

  const panHandlers =
    count > 1
      ? {
          onPanStart: () => {
            dragged.current = true;
            x.stop();
            panFrom.current = x.get();
          },
          onPan: (_: PointerEvent, info: PanInfo) => x.set(rubberBand(panFrom.current + info.offset.x, -(count - 1) * step, 0, EDGE_ELASTIC, EDGE_ELASTIC)),
          onPanEnd: (_: PointerEvent, info: PanInfo) => {
            settle(info);
            window.setTimeout(() => (dragged.current = false), 0);
          },
        }
      : {};

  const go = (next: number) => {
    const target = clamp(next);
    if (target !== index) onIndexChange(target);
  };

  return { viewport, x, step, dragged, panHandlers, go };
}
