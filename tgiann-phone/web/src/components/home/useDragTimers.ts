import { useEffect, useRef } from "react";
import { EDGE_FLIP_MS, EDGE_ZONE, FOLDER_ARM_MS, FOLDER_OPEN_MS } from "@/components/home/homeTuning";
import { SCREEN_W } from "@/lib/homeGeometry";

interface DragTimerHandlers {
  onArm: () => void;
  onOpenFolder: (folderId: string) => void;
  onEdgeFlip: (dir: -1 | 1) => void;
}

interface TimerState {
  arm: number;
  open: number;
  edge: number;
  dir: 0 | -1 | 1;
}

function stopFolder(t: TimerState) {
  window.clearTimeout(t.arm);
  window.clearTimeout(t.open);
  t.arm = 0;
  t.open = 0;
}

function stopEdge(t: TimerState) {
  window.clearTimeout(t.edge);
  t.edge = 0;
  t.dir = 0;
}

/** Hover timers of a drag: folder plate arming, folder spring-open and edge page flips. */
export function useDragTimers(handlers: DragTimerHandlers) {
  "use no memo";
  const h = useRef(handlers);
  const timers = useRef<TimerState>({ arm: 0, open: 0, edge: 0, dir: 0 });

  useEffect(() => {
    h.current = handlers;
  });

  useEffect(() => {
    const t = timers.current;
    return () => {
      stopFolder(t);
      stopEdge(t);
    };
  }, []);

  const armFolder = (id: string, opensFolder: boolean) => {
    const t = timers.current;
    stopFolder(t);
    t.arm = window.setTimeout(() => h.current.onArm(), FOLDER_ARM_MS);
    if (opensFolder) t.open = window.setTimeout(() => h.current.onOpenFolder(id), FOLDER_OPEN_MS);
  };

  /** Pointer x in screen units (null = paging off). Holding in an edge band flips a page every EDGE_FLIP_MS. */
  const edge = (x: number | null) => {
    const t = timers.current;
    const dir: 0 | -1 | 1 = x === null ? 0 : x < EDGE_ZONE ? -1 : x > SCREEN_W - EDGE_ZONE ? 1 : 0;
    if (dir === t.dir) return;
    stopEdge(t);
    t.dir = dir;
    if (dir === 0) return;
    const tick = () => {
      h.current.onEdgeFlip(dir);
      t.edge = window.setTimeout(tick, EDGE_FLIP_MS);
    };
    t.edge = window.setTimeout(tick, EDGE_FLIP_MS);
  };

  return {
    armFolder,
    edge,
    clearFolder: () => stopFolder(timers.current),
    clearAll: () => {
      stopFolder(timers.current);
      stopEdge(timers.current);
    },
  };
}
