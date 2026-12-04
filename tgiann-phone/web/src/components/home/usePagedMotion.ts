import { useEffect, useRef, useState } from "react";
import { animate, useMotionValue, useTransform, type AnimationPlaybackControls } from "motion/react";
import { useAnim } from "@/lib/anim";
import { PROJECT_DECEL, RUBBER_BAND, WHEEL_GESTURE_MS } from "@/components/home/homeTuning";

interface Sample {
  x: number;
  t: number;
}

interface PagedMotionOptions {
  count: number;
  /** Page width in screen units. */
  width: number;
  initial?: number;
  onSettle?: (page: number) => void;
  onMove?: () => void;
}

function rubber(over: number, dim: number): number {
  return (over * dim * RUBBER_BAND) / (dim + RUBBER_BAND * Math.abs(over));
}

/**
 * Horizontal pager on a motion value in screen units: 1:1 tracking, rubber band past
 * the ends, momentum-projected release with velocity handoff, one page per wheel gesture.
 */
export function usePagedMotion({ count, width, initial = 0, onSettle, onMove }: PagedMotionOptions) {
  "use no memo";
  const anim = useAnim();
  const start = Math.max(0, Math.min(count - 1, initial));
  const [page, setPage] = useState(start);
  if (page > count - 1) setPage(Math.max(0, count - 1));
  const pageRef = useRef(start);
  const offset = useMotionValue(-start * width);
  const x = useTransform(offset, (v) => `calc(var(--u) * ${v})`);
  const controls = useRef<AnimationPlaybackControls | null>(null);
  const swipe = useRef<{ base: number; from: number; samples: Sample[] } | null>(null);
  const wheel = useRef({ last: 0, used: false });

  const goTo = (target: number, velocity = 0) => {
    const next = Math.max(0, Math.min(count - 1, target));
    pageRef.current = next;
    setPage(next);
    onMove?.();
    controls.current?.stop();
    controls.current = animate(offset, -next * width, {
      ...anim.homeFx.pagerSnap,
      velocity,
      onComplete: () => onSettle?.(next),
    });
  };

  /** Instant jump, no animation (a folder opening on its first page). */
  const reset = (target: number) => {
    controls.current?.stop();
    pageRef.current = target;
    setPage(target);
    offset.jump(-target * width);
  };

  useEffect(() => {
    if (pageRef.current <= count - 1) return;
    const last = Math.max(0, count - 1);
    pageRef.current = last;
    controls.current?.stop();
    controls.current = animate(offset, -last * width, { ...anim.homeFx.pagerSnap, onComplete: () => onSettle?.(last) });
  });

  const swipeStart = () => {
    controls.current?.stop();
    swipe.current = { base: offset.get(), from: pageRef.current, samples: [] };
    onMove?.();
  };

  const swipeMove = (dx: number) => {
    const s = swipe.current;
    if (!s) return;
    const min = -(count - 1) * width;
    const raw = s.base + dx;
    const v = raw > 0 ? rubber(raw, width) : raw < min ? min - rubber(min - raw, width) : raw;
    offset.set(v);
    const now = performance.now();
    s.samples.push({ x: v, t: now });
    while (s.samples.length > 2 && now - s.samples[0].t > 100) s.samples.shift();
  };

  const swipeEnd = () => {
    const s = swipe.current;
    swipe.current = null;
    if (!s) return;
    const first = s.samples[0];
    const last = s.samples[s.samples.length - 1];
    const dt = first && last ? (last.t - first.t) / 1000 : 0;
    const velocity = dt > 0 ? (last.x - first.x) / dt : 0;
    const projected = offset.get() + ((velocity / 1000) * PROJECT_DECEL) / (1 - PROJECT_DECEL);
    const target = Math.round(-projected / width);
    goTo(Math.max(s.from - 1, Math.min(s.from + 1, target)), velocity);
  };

  const onWheel = (delta: number) => {
    const now = performance.now();
    const w = wheel.current;
    if (now - w.last > WHEEL_GESTURE_MS) w.used = false;
    w.last = now;
    if (w.used || Math.abs(delta) < 2) return;
    w.used = true;
    goTo(pageRef.current + Math.sign(delta));
  };

  return { page, pageRef, offset, x, goTo, reset, swipeStart, swipeMove, swipeEnd, onWheel };
}
