import { useRef } from "react";
import { placeItem } from "@/lib/homeReflow";
import { REFLOW_DWELL_MS } from "@/components/home/homeTuning";
import { targetKey, type DragTarget, type DragView } from "@/components/home/dragTypes";

interface Pending {
  key: string;
  target: DragTarget;
  since: number;
  timer: number;
}

/**
 * Pushing icons aside waits for a short dwell on the cell, so passing over an icon on the
 * way to its center (folder intent) does not shove it away first.
 */
export function useReflowDwell(recheck: () => void) {
  "use no memo";
  const pending = useRef<Pending | null>(null);

  const clear = () => {
    if (pending.current) window.clearTimeout(pending.current.timer);
    pending.current = null;
  };

  /** True while `target` must keep waiting before it applies. */
  const holds = (v: DragView, target: DragTarget): boolean => {
    if (target.kind !== "cell") return false;
    const placed = placeItem(v.session.base, v.session.item, target.cell);
    if (!placed || placed.others === v.session.base) return false;
    const key = targetKey(target);
    const p = pending.current;
    if (p?.key === key) return performance.now() - p.since < REFLOW_DWELL_MS;
    clear();
    pending.current = { key, target, since: performance.now(), timer: window.setTimeout(recheck, REFLOW_DWELL_MS + 16) };
    return true;
  };

  /** The waiting target, handed over once (a drop lands on it right away). */
  const take = (): DragTarget | null => {
    const target = pending.current?.target ?? null;
    clear();
    return target;
  };

  return { holds, clear, take };
}
