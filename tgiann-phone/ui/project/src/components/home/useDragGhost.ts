import { useRef, useState } from "react";
import { animate, useMotionValue } from "motion/react";
import type { ScreenRect } from "@/lib/homeIconRects";
import { useAnim } from "@/lib/anim";
import type { GhostVisual } from "@/components/home/dragTypes";
import { MENU_LIFT_SCALE } from "@/components/home/homeTuning";

/** The lifted copy of a tile: position (top-left, screen units) and scale as motion values. */
export function useDragGhost() {
  "use no memo";
  const anim = useAnim();
  const [visual, setVisual] = useState<GhostVisual | null>(null);
  const [hiddenKey, setHiddenKey] = useState<string | null>(null);
  const gx = useMotionValue(0);
  const gy = useMotionValue(0);
  const gs = useMotionValue(1);
  const size = useRef({ w: 60, h: 60 });
  const token = useRef(0);
  const lifted = useRef<ScreenRect | null>(null);

  const show = (next: GhostVisual, key: string, rect: ScreenRect, scale: number) => {
    token.current++;
    size.current = { w: next.w, h: next.h };
    gx.jump(rect.x);
    gy.jump(rect.y);
    gs.jump(1);
    setVisual(next);
    setHiddenKey(key);
    animate(gs, scale, anim.homeFx.lift);
  };

  const hide = () => {
    token.current++;
    setVisual(null);
    setHiddenKey(null);
  };

  const scaleTo = (scale: number) => animate(gs, scale, anim.homeFx.lift);

  /** Springs to a slot; `onDone` runs once, unless another fly or show took over. */
  const flyTo = (rect: ScreenRect, scale: number, onDone: () => void) => {
    const mine = ++token.current;
    const t = anim.homeFx.drop;
    let left = 3;
    const step = () => {
      left--;
      if (left === 0 && token.current === mine) onDone();
    };
    animate(gx, rect.x, { ...t, onComplete: step });
    animate(gy, rect.y, { ...t, onComplete: step });
    animate(gs, scale, { ...t, onComplete: step });
  };

  const follow = (x: number, y: number) => {
    gx.jump(x);
    gy.jump(y);
  };

  /** Context-menu lift: the tile rises in place. */
  const lift = (next: GhostVisual, key: string, rect: ScreenRect) => {
    lifted.current = rect;
    show(next, key, rect, MENU_LIFT_SCALE);
  };

  const unlift = () => {
    const rect = lifted.current;
    lifted.current = null;
    if (rect) flyTo(rect, 1, hide);
  };

  /** Ends a lift without animating back; true when there was one (a drag takes it over). */
  const takeLift = () => {
    const was = lifted.current !== null;
    lifted.current = null;
    return was;
  };

  return { visual, hiddenKey, gx, gy, gs, size, show, hide, scaleTo, flyTo, follow, lift, unlift, takeLift };
}
