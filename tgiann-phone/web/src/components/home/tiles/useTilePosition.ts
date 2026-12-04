import { useEffect, useRef } from "react";
import { animate, useMotionValue, useTransform, type Transition } from "motion/react";

const toU = (v: number) => `calc(var(--u) * ${v})`;

/** Tile position as motion values in screen units: a changed slot springs over, the first slot is set directly. */
export function useTilePosition(x: number, y: number, transition: Transition) {
  const mx = useMotionValue(x);
  const my = useMotionValue(y);
  const last = useRef({ x, y });

  useEffect(() => {
    if (last.current.x === x && last.current.y === y) return;
    last.current = { x, y };
    animate(mx, x, transition);
    animate(my, y, transition);
  }, [x, y, mx, my, transition]);

  return { x: useTransform(mx, toU), y: useTransform(my, toU) };
}
